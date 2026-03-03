import { Match } from 'effect'

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',').map((o) => o.trim()) ?? []
const isDevelopment = process.env.NODE_ENV !== 'production'
const isLocalDevelopmentOrigin = (origin: string): boolean => {
  try {
    const url = new URL(origin)

    return ['localhost', '127.0.0.1'].includes(url.hostname) && ['http:', 'https:'].includes(url.protocol)
  } catch {
    return false
  }
}

export const isAllowedOrigin = (origin: string): boolean =>
  Match.value(origin).pipe(
    Match.when(
      (o) => isDevelopment && isLocalDevelopmentOrigin(o),
      () => true,
    ),
    Match.when(
      (o) => allowedOrigins.includes(o),
      () => true,
    ),
    Match.orElse(() => false),
  )
