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

const LOGIN_ATTEMPT_TTL_MS = 10 * 60 * 1000 // 10 minutes

export const initiateLogin =
  (ctx: ServiceContext) =>
  ({ login_challenge, ip, userAgent }: InitiateLoginInput & { ip: string | null; userAgent: string | null }) =>
    pipe(
      Effect.tryPromise({
        try: () => ctx.hydra.getOAuth2LoginRequest({ loginChallenge: login_challenge }),
        catch: () => new HydraError({ message: 'Failed to fetch login request from Hydra' }),
      }),
      Effect.flatMap(({ data }) =>
        Effect.tryPromise({
          try: () =>
            ctx.queries.insertLoginAttempt(ctx.db)({
              hydraChallenge: login_challenge,
              hydraClientId: data.client?.client_id ?? '',
              ipAddress: ip,
              userAgent,
              expiresAt: new Date(Date.now() + LOGIN_ATTEMPT_TTL_MS),
            }),
          catch: () => new HydraError({ message: 'Failed to create login attempt' }),
        }),
      ),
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
          try: () => ctx.queries.getUserByEthereumAddress(ctx.db)(ethereumAddress),
          catch: () => new HydraError({ message: 'Failed to fetch user' }),
        }).pipe(
          Effect.flatMap(user =>
            user ? Effect.succeed({ attempt, user }) : Effect.fail(new HydraError({ message: 'User not found' })),
          ),
        ),
      ),
      Effect.flatMap(({ attempt, user }) =>
        Effect.tryPromise({
          try: () => oidc.acceptLogin(ctx.hydra)(login_challenge, user.id),
          catch: () => new HydraError({ message: 'Failed to accept login in Hydra' }),
        }).pipe(
          Effect.flatMap(({ data }) =>
            Effect.tryPromise({
              try: () =>
                ctx.queries
                  .updateLoginAttempt(ctx.db)(attempt.id, {
                    userId: user.id,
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
