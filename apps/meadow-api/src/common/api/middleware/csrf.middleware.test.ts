import { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const originalEnv = process.env

const buildApp = () => {
  const app = new Hono()

  app.use('*', async (c, next) => {
    c.header('x-middleware', 'reached')
    await next()
  })

  return app
}

describe('csrfMiddleware', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env = { ...originalEnv, NODE_ENV: 'test' }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('allows unsafe requests without a session cookie', async () => {
    const { csrfMiddleware } = await import('./csrf.middleware')
    const app = buildApp()

    app.use('*', csrfMiddleware)
    app.post('/', c => c.json({ ok: true }))

    const res = await app.request('/', { method: 'POST' })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('rejects unsafe session-backed requests without an origin', async () => {
    const { csrfMiddleware } = await import('./csrf.middleware')
    const app = buildApp()

    app.use('*', csrfMiddleware)
    app.post('/', c => c.json({ ok: true }))

    const res = await app.request('/', {
      method: 'POST',
      headers: { cookie: 'meadow_session=session-1' },
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Origin is not allowed' })
  })

  it('rejects unsafe session-backed requests from disallowed origins', async () => {
    const { csrfMiddleware } = await import('./csrf.middleware')
    const app = buildApp()

    app.use('*', csrfMiddleware)
    app.delete('/', c => c.json({ ok: true }))

    const res = await app.request('/', {
      method: 'DELETE',
      headers: {
        cookie: 'meadow_session=session-1',
        origin: 'https://evil.example.com',
      },
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Origin is not allowed' })
  })

  it('allows unsafe session-backed requests from allowed local origins outside production', async () => {
    const { csrfMiddleware } = await import('./csrf.middleware')
    const app = buildApp()

    app.use('*', csrfMiddleware)
    app.patch('/', c => c.json({ ok: true }))

    const res = await app.request('/', {
      method: 'PATCH',
      headers: {
        cookie: 'meadow_session=session-1',
        origin: 'http://localhost:3000',
      },
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })
})
