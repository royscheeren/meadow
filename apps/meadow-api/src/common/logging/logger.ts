import pino, { LoggerOptions } from 'pino'

const pinoOptions: LoggerOptions = {
  level: process.env.LOG_LEVEL || 'info',
}

if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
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
