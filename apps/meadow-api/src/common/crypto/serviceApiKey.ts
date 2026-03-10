import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const KEY_DELIMITER = '.'
const SCRYPT_KEY_LENGTH = 64

export const parseServiceApiKey = (rawKey: string) => {
  const trimmed = rawKey.trim()
  const delimiterIndex = trimmed.indexOf(KEY_DELIMITER)

  if (delimiterIndex <= 0 || delimiterIndex === trimmed.length - 1) return null

  return {
    keyPrefix: trimmed.slice(0, delimiterIndex),
    secret: trimmed.slice(delimiterIndex + 1),
  }
}

export const hashServiceApiKeySecret = (secret: string, salt = randomBytes(16).toString('hex')) => {
  const hash = scryptSync(secret, salt, SCRYPT_KEY_LENGTH).toString('hex')
  return `${salt}:${hash}`
}

export const verifyServiceApiKeySecret = (secret: string, storedHash: string) => {
  const [salt, expectedHash] = storedHash.split(':')
  if (!salt || !expectedHash) return false

  const actualHash = scryptSync(secret, salt, SCRYPT_KEY_LENGTH)
  const expected = Buffer.from(expectedHash, 'hex')

  if (actualHash.length !== expected.length) return false

  return timingSafeEqual(actualHash, expected)
}

const normalizeSegment = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

export const createServiceApiKeyValue = (serviceName: string, environment: string) => {
  const prefixSuffix = randomBytes(4).toString('hex')
  const secret = randomBytes(24).toString('hex')
  const keyPrefix = `msk_${normalizeSegment(environment)}_${normalizeSegment(serviceName)}_${prefixSuffix}`

  return {
    rawKey: `${keyPrefix}${KEY_DELIMITER}${secret}`,
    keyPrefix,
    secretHash: hashServiceApiKeySecret(secret),
  }
}
