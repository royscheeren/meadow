import { createMiddleware } from 'hono/factory'
import camelcaseKeys from 'camelcase-keys'

export const responseMiddleware = createMiddleware(async (c, next) => {
  await next()

  const contentType = c.res.headers.get('content-type')
  if (!contentType?.includes('application/json')) return

  const body = await c.res.json()
  const camelBody = camelcaseKeys(body, { deep: true })

  c.res = new Response(JSON.stringify(camelBody), {
    status: c.res.status,
    headers: c.res.headers,
  })
})
