import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const originalEnv = process.env

describe('isAllowedOrigin', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('allows configured production origins', async () => {
    process.env.NODE_ENV = 'production'
    process.env.ALLOWED_ORIGINS = 'https://app.example.com, https://admin.example.com'

    const { isAllowedOrigin } = await import('./origin')

    expect(isAllowedOrigin('https://app.example.com')).toBe(true)
    expect(isAllowedOrigin('https://unknown.example.com')).toBe(false)
  })

  it('allows local development origins outside production', async () => {
    process.env.NODE_ENV = 'development'
    delete process.env.ALLOWED_ORIGINS

    const { isAllowedOrigin } = await import('./origin')

    expect(isAllowedOrigin('http://localhost:3000')).toBe(true)
    expect(isAllowedOrigin('https://127.0.0.1:5173')).toBe(true)
    expect(isAllowedOrigin('notaurl')).toBe(false)
  })
})
