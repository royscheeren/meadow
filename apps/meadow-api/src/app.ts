import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { prettyJSON } from 'hono/pretty-json'

import { isAllowedOrigin } from './common/utils/origin'
import { adminRoutes } from './routes/admin.routes'
import { authRoutes } from './routes/auth.routes'
import { authzRoutes } from './routes/authz.routes'
import { applicationRoutes } from './routes/application.routes'
import { hydraRoutes } from './routes/hydra.routes'
import { tenantRoutes } from './routes/tenant.routes'
import { endUserRoutes } from './routes/enduser.routes'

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
