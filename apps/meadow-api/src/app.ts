import { Hono } from 'hono'
import { prettyJSON } from 'hono/pretty-json'

const app = new Hono()

app.use(prettyJSON())

app.get('/', (c) => c.json({ status: 'ok', service: 'meadow-api' }))

export { app }
