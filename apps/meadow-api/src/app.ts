import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { prettyJSON } from 'hono/pretty-json'

import { isAllowedOrigin } from './common/utils/origin.js'
import { adminRoutes } from './routes/admin.routes.js'
import { authRoutes } from './routes/auth.routes.js'
import { authzRoutes } from './routes/authz.routes.js'
import { applicationRoutes } from './routes/application.routes.js'
import { hydraRoutes } from './routes/hydra.routes.js'
import { tenantRoutes } from './routes/tenant.routes.js'
import { endUserRoutes } from './routes/enduser.routes.js'

const app = new Hono()

app.use(
  '*',
  cors({
    origin: o => (isAllowedOrigin(o) ? o : null),
    credentials: true,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
)

app.use(prettyJSON())

app.get('/', c => c.json({ status: 'ok', service: 'meadow-api' }))

app.route('/auth', authRoutes)
app.route('/authz', authzRoutes)
app.route('/tenants', tenantRoutes)
app.route('/users', endUserRoutes)
app.route('/applications', applicationRoutes)
app.route('/admin', adminRoutes)
app.route('/hydra', hydraRoutes)

export { app }
