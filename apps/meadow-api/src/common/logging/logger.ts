import { createRequire } from 'node:module'
import pino, { LoggerOptions } from 'pino'

const require = createRequire(import.meta.url)

const pinoOptions: LoggerOptions = {
  level: process.env.LOG_LEVEL || 'info',
}

const hasPinoPretty = (() => {
  try {
    require.resolve('pino-pretty')
    return true
  } catch {
    return false
  }
})()

if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test' && hasPinoPretty) {
  pinoOptions.transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l',
      ignore: 'pid,hostname',
    },
  }
}

const logger = pino(pinoOptions)

export type PinoLogger = typeof logger

export default logger
