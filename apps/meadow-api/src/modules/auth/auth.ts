import { Data, Effect, pipe } from 'effect'

import { buildSiweMessage, generateNonce, verifyEthereumSignature } from '../../common/crypto/ethereum.js'
import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { env } from '../../common/config/env.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { CompleteSigninInput, CreateSigninRequestInput } from './auth.validation.js'

export class AuthError extends Data.TaggedError('AuthError')<{ message: string }> {}

export type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
const SIGNIN_REQUEST_TTL_MS = 5 * 60 * 1000 // 5 minutes

export const insertSigninRequest =
  ({ db, queries, logger }: ServiceContext) =>
  async ({ ethereumAddress }: CreateSigninRequestInput) => {
    const nonce = generateNonce()
    const expiresAt = new Date(Date.now() + SIGNIN_REQUEST_TTL_MS)
    const address = ethereumAddress.toLowerCase()

    const message = buildSiweMessage({
      domain: new URL(env.EXTERNAL_URL).host,
      address,
      uri: env.EXTERNAL_URL,
      nonce,
    })

    const request = await queries.insertSigninRequest(db)({
      ethereumAddress: address,
      nonce,
      message,
      expiresAt,
    })

    if (!request) {
      logger.error({ ethereumAddress }, 'Failed to insert signin request')
      throw new Error('Failed to create signin request')
    }

    return request
  }

export const completeSignin =
  (ctx: ServiceContext) =>
  ({ id, signature, ethereumAddress, ip, userAgent }: CompleteSigninInput) =>
    pipe(
      Effect.tryPromise({
        try: () => ctx.queries.getSigninRequestById(ctx.db)(id),
        catch: () => new AuthError({ message: 'Failed to fetch signin request' }),
      }),
      Effect.flatMap(request =>
        request ? Effect.succeed(request) : Effect.fail(new AuthError({ message: 'Signin request not found' })),
      ),
      Effect.flatMap(request =>
        request.status !== 'pending'
          ? Effect.fail(new AuthError({ message: 'Signin request is no longer valid' }))
          : Effect.succeed(request),
      ),
      Effect.flatMap(request =>
        request.expiresAt < new Date()
          ? Effect.fail(new AuthError({ message: 'Signin request has expired' }))
          : Effect.succeed(request),
      ),
      Effect.flatMap(request => {
        const recovered = verifyEthereumSignature(request.message, signature)
        return recovered === ethereumAddress.toLowerCase()
          ? Effect.succeed(request)
          : Effect.fail(new AuthError({ message: 'Invalid signature' }))
      }),
      Effect.flatMap(request =>
        Effect.tryPromise({
          try: () => ctx.queries.updateSigninRequest(ctx.db)(id, { status: 'completed' }).then(() => request),
          catch: () => new AuthError({ message: 'Failed to update signin request' }),
        }),
      ),
      Effect.flatMap(request =>
        Effect.tryPromise({
          try: async () => {
            const address = request.ethereumAddress
            const existing = await ctx.queries.getTenantByScopedIdentifier(ctx.db)(address)
            if (existing) return existing
            const created = await ctx.queries.insertTenant(ctx.db)({})
            if (!created) throw new Error('Failed to create tenant')
            await ctx.queries.insertGlobalIdentifier(ctx.db)({
              tenantId: created.id,
              method: 'ethereum',
              namespace: 'eip155',
              chainId: '1',
              scopedIdentifier: address,
            })
            return created
          },
          catch: () => new AuthError({ message: 'Failed to get or create tenant' }),
        }),
      ),
      Effect.flatMap(tenant =>
        Effect.tryPromise({
          try: () =>
            ctx.queries.createSession(ctx.db)({
              tenantId: tenant.id,
              ipAddress: ip,
              userAgent,
              expiresAt: new Date(Date.now() + SESSION_TTL_MS),
            }),
          catch: () => new AuthError({ message: 'Failed to create session' }),
        }),
      ),
    )

export const destroySession =
  ({ db, queries }: ServiceContext) =>
  async (sessionId: string) =>
    queries.deleteSession(db)(sessionId)
