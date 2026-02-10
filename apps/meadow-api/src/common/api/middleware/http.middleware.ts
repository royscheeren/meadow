import { Context, Next } from 'hono'

import mainLogger from '../../logging/logger.js'

export const pinoHttpMiddleware = () => async (c: Context, next: Next) => {
  const start = Date.now()
  const { method } = c.req
  const url = c.req.url
  const userAgent = c.req.header('user-agent') ?? ''
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? c.req.header('remote-addr') ?? ''

  mainLogger.info({ req: { method, url, headers: { 'user-agent': userAgent }, remoteAddress: ip } }, `-> ${method} ${url}`)

  await next()

  const duration = Date.now() - start
  const { status } = c.res
  const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info'

  mainLogger[level]({ res: { status }, duration, req: { method, url } }, `<- ${method} ${url} ${status} [${duration}ms]`)
}
