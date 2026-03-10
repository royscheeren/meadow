import { describe, expect, it } from 'vitest'

import {
  createServiceApiKeyValue,
  hashServiceApiKeySecret,
  parseServiceApiKey,
  verifyServiceApiKeySecret,
} from './serviceApiKey.js'

describe('serviceApiKey crypto helpers', () => {
  it('parses valid service keys into prefix and secret', () => {
    expect(parseServiceApiKey('msk_development_harbour_abcd1234.secret')).toEqual({
      keyPrefix: 'msk_development_harbour_abcd1234',
      secret: 'secret',
    })
  })

  it('rejects malformed service keys', () => {
    expect(parseServiceApiKey('')).toBeNull()
    expect(parseServiceApiKey('missing-delimiter')).toBeNull()
    expect(parseServiceApiKey('.secret-only')).toBeNull()
    expect(parseServiceApiKey('prefix-only.')).toBeNull()
  })

  it('hashes and verifies service key secrets', () => {
    const storedHash = hashServiceApiKeySecret('super-secret')

    expect(verifyServiceApiKeySecret('super-secret', storedHash)).toBe(true)
    expect(verifyServiceApiKeySecret('not-the-secret', storedHash)).toBe(false)
  })

  it('returns false for invalid stored hash shapes', () => {
    expect(verifyServiceApiKeySecret('super-secret', 'invalid')).toBe(false)
  })

  it('creates normalized service key values', () => {
    const generated = createServiceApiKeyValue('Gatehouse API', 'Production Env')
    const parsed = parseServiceApiKey(generated.rawKey)

    expect(parsed).not.toBeNull()
    expect(generated.keyPrefix).toMatch(/^msk_production_env_gatehouse_api_[0-9a-f]{8}$/)
    expect(verifyServiceApiKeySecret(parsed!.secret, generated.secretHash)).toBe(true)
  })
})
