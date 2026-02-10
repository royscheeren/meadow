import { Match } from 'effect'

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',').map(o => o.trim()) ?? []
const isDevelopment = process.env.NODE_ENV !== 'production'

export const isAllowedOrigin = (origin: string): boolean =>
  Match.value(origin).pipe(
    Match.when(
      o => isDevelopment && o === 'http://localhost:4200',
      () => true,
    ),
    Match.when(
      o => allowedOrigins.includes(o),
      () => true,
    ),
    Match.orElse(() => false),
  )
