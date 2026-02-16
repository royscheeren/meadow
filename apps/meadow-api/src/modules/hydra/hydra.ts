import { Data, Effect, pipe } from 'effect'

import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { HydraAdmin } from '../../common/hydra/client.js'
import * as oidc from '../../common/hydra/oidc.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { CompleteLoginInput, ConsentInput, InitiateLoginInput } from './hydra.validation.js'

export class HydraError extends Data.TaggedError('HydraError')<{ message: string }> {}

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
  hydra: HydraAdmin
}

const LOGIN_ATTEMPT_TTL_MS = 10 * 60 * 1000

export const initiateLogin =
  (ctx: ServiceContext) =>
  ({ login_challenge, ip, userAgent }: InitiateLoginInput & { ip: string | null; userAgent: string | null }) =>
    pipe(
      Effect.tryPromise({
        try: () => ctx.hydra.getOAuth2LoginRequest({ loginChallenge: login_challenge }),
        catch: () => new HydraError({ message: 'Failed to fetch login request from Hydra' }),
      }),
      Effect.flatMap(({ data }) => {
        const hydraClientId = data.client?.client_id ?? ''
        return pipe(
          Effect.tryPromise({
            try: () => ctx.queries.getEnvironmentByHydraClientId(ctx.db)(hydraClientId),
            catch: () => new HydraError({ message: 'Failed to fetch environment' }),
          }),
          Effect.flatMap(env =>
            Effect.tryPromise({
              try: () =>
                ctx.queries.insertLoginAttempt(ctx.db)({
                  hydraChallenge: login_challenge,
                  hydraClientId,
                  environmentId: env?.id ?? null,
                  ipAddress: ip,
                  userAgent,
                  expiresAt: new Date(Date.now() + LOGIN_ATTEMPT_TTL_MS),
                }),
              catch: () => new HydraError({ message: 'Failed to create login attempt' }),
            }),
          ),
        )
      }),
    )

export const completeLogin =
  (ctx: ServiceContext) =>
  ({ login_challenge, ethereumAddress }: CompleteLoginInput) =>
    pipe(
      Effect.tryPromise({
        try: () => ctx.queries.getLoginAttemptByChallenge(ctx.db)(login_challenge),
        catch: () => new HydraError({ message: 'Failed to fetch login attempt' }),
      }),
      Effect.flatMap(attempt =>
        attempt ? Effect.succeed(attempt) : Effect.fail(new HydraError({ message: 'Login attempt not found' })),
      ),
      Effect.flatMap(attempt =>
        attempt.status !== 'pending'
          ? Effect.fail(new HydraError({ message: 'Login attempt is no longer valid' }))
          : Effect.succeed(attempt),
      ),
      Effect.flatMap(attempt =>
        Effect.tryPromise({
          try: () => ctx.queries.getEnvironmentByHydraClientId(ctx.db)(attempt.hydraClientId),
          catch: () => new HydraError({ message: 'Failed to fetch environment' }),
        }).pipe(
          Effect.flatMap(env =>
            env
              ? Effect.succeed({ attempt, tenantId: env.tenantId, environmentId: env.id })
              : Effect.fail(new HydraError({ message: 'Environment not found for this login' })),
          ),
        ),
      ),
      Effect.flatMap(({ attempt, tenantId, environmentId }) =>
        Effect.tryPromise({
          try: () =>
            ctx.queries.getOrCreateEnvironmentUser(ctx.db)(tenantId, environmentId, {
              method: 'did:pkh',
              namespace: 'eip155',
              chainId: '1',
              scopedIdentifier: ethereumAddress.toLowerCase(),
            }),
          catch: () => new HydraError({ message: 'Failed to get or create end user' }),
        }).pipe(
          Effect.flatMap(endUser =>
            endUser
              ? Effect.succeed({ attempt, endUser })
              : Effect.fail(new HydraError({ message: 'Failed to resolve end user' })),
          ),
        ),
      ),
      Effect.flatMap(({ attempt, endUser }) =>
        endUser.status === 'blocked'
          ? Effect.fail(new HydraError({ message: 'User is blocked' }))
          : Effect.succeed({ attempt, endUser }),
      ),
      Effect.flatMap(({ attempt, endUser }) =>
        Effect.tryPromise({
          try: () => oidc.acceptLogin(ctx.hydra)(login_challenge, endUser.id),
          catch: () => new HydraError({ message: 'Failed to accept login in Hydra' }),
        }).pipe(
          Effect.flatMap(({ data }) =>
            Effect.tryPromise({
              try: () =>
                ctx.queries
                  .updateLoginAttempt(ctx.db)(attempt.id, {
                    userId: endUser.id,
                    status: 'success',
                    redirectUrl: data.redirect_to,
                    completedAt: new Date(),
                  })
                  .then(() => data.redirect_to),
              catch: () => new HydraError({ message: 'Failed to update login attempt' }),
            }),
          ),
        ),
      ),
    )

export const handleConsent =
  (ctx: ServiceContext) =>
  ({ consent_challenge }: ConsentInput) =>
    pipe(
      Effect.tryPromise({
        try: () => oidc.acceptConsent(ctx.hydra)(consent_challenge),
        catch: () => new HydraError({ message: 'Failed to accept consent in Hydra' }),
      }),
      Effect.map(({ data }) => data.redirect_to),
    )
