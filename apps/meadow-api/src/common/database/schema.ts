import { relations, sql } from 'drizzle-orm'
import {
  index,
  jsonb,
  pgEnum,
  pgPolicy,
  pgRole,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const currentTenantId = sql`(current_setting('app.tenant_id', true))::uuid`
export const meadowRlsRole = pgRole('meadow_rls')

const tenantScopedUsing = (tenantId: { getSQL: () => unknown }) => sql`${tenantId} = ${currentTenantId}`
const tenantScopedWithCheck = (tenantId: { getSQL: () => unknown }) => sql`${tenantId} = ${currentTenantId}`

export const tenantStatusEnum = pgEnum('tenant_status', ['pending', 'approved', 'rejected', 'suspended', 'archived'])
export const tenantTypeEnum = pgEnum('tenant_type', ['admin', 'tenant'])
export const endUserStatusEnum = pgEnum('end_user_status', ['active', 'blocked'])
export const signinRequestStatusEnum = pgEnum('signin_request_status', ['pending', 'completed', 'expired'])
export const loginAttemptStatusEnum = pgEnum('login_attempt_status', ['pending', 'success', 'failed'])
export const environmentTypeEnum = pgEnum('environment_type', ['development', 'production'])
export const internalServiceNameEnum = pgEnum('internal_service_name', ['harbour', 'gatehouse', 'wallet'])
export const serviceApiKeyStatusEnum = pgEnum('service_api_key_status', ['active', 'rotating', 'revoked'])
export const entitlementEffectEnum = pgEnum('entitlement_effect', ['allow', 'deny'])
export const entitlementStatusEnum = pgEnum('entitlement_status', ['active', 'inactive'])

export const tenants = pgTable('tenants', {
  id: uuid().primaryKey().defaultRandom(),
  name: text('name').notNull().default(''),
  status: tenantStatusEnum().notNull().default('pending'),
  type: tenantTypeEnum().notNull().default('tenant'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  modifiedAt: timestamp('modified_at').defaultNow().notNull(),
})

export const globalIdentifiers = pgTable(
  'global_identifiers',
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    method: varchar('method', { length: 255 }).notNull(),
    namespace: varchar('namespace', { length: 255 }),
    chainId: varchar('chain_id', { length: 255 }),
    fqdn: text('fqdn'),
    scopedIdentifier: text('scoped_identifier').notNull(),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  (table) => [
    index('global_identifiers_tenant_id_idx').on(table.tenantId),
    index('global_identifiers_user_id_idx').on(table.userId),
    index('global_identifiers_scoped_identifier_idx').on(table.scopedIdentifier),
    pgPolicy('global_identifiers_tenant_isolation', {
      for: 'all',
      to: meadowRlsRole,
      using: tenantScopedUsing(table.tenantId),
      withCheck: tenantScopedWithCheck(table.tenantId),
    }),
  ],
)

export const sessions = pgTable(
  'sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('sessions_tenant_id_idx').on(table.tenantId)],
)

export const signinRequests = pgTable(
  'signin_requests',
  {
    id: uuid().primaryKey().defaultRandom(),
    ethereumAddress: text('ethereum_address').notNull(),
    nonce: text('nonce').notNull(),
    message: text('message').notNull(),
    status: signinRequestStatusEnum().notNull().default('pending'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('signin_requests_ethereum_address_idx').on(table.ethereumAddress)],
)

export const serviceApiKeys = pgTable(
  'service_api_keys',
  {
    id: uuid().primaryKey().defaultRandom(),
    serviceName: internalServiceNameEnum('service_name').notNull(),
    environment: text('environment').notNull(),
    keyPrefix: text('key_prefix').notNull().unique(),
    secretHash: text('secret_hash').notNull(),
    status: serviceApiKeyStatusEnum('status').notNull().default('active'),
    expiresAt: timestamp('expires_at'),
    lastUsedAt: timestamp('last_used_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    rotatedAt: timestamp('rotated_at'),
    metadata: jsonb('metadata'),
  },
  (table) => [
    index('service_api_keys_service_name_idx').on(table.serviceName),
    index('service_api_keys_status_idx').on(table.status),
  ],
)

export const applications = pgTable(
  'applications',
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  (table) => [
    index('applications_tenant_id_idx').on(table.tenantId),
    pgPolicy('applications_tenant_isolation', {
      for: 'all',
      to: meadowRlsRole,
      using: tenantScopedUsing(table.tenantId),
      withCheck: tenantScopedWithCheck(table.tenantId),
    }),
  ],
)

export const environments = pgTable(
  'environments',
  {
    id: uuid().primaryKey().defaultRandom(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    type: environmentTypeEnum().notNull(),
    hydraClientId: text('hydra_client_id').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  (table) => [
    index('environments_application_id_idx').on(table.applicationId),
    index('environments_tenant_id_idx').on(table.tenantId),
    unique('environments_app_type_unique').on(table.applicationId, table.type),
    pgPolicy('environments_tenant_isolation', {
      for: 'all',
      to: meadowRlsRole,
      using: tenantScopedUsing(table.tenantId),
      withCheck: tenantScopedWithCheck(table.tenantId),
    }),
  ],
)

export const tenantEntitlements = pgTable(
  'tenant_entitlements',
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    serviceName: internalServiceNameEnum('service_name').notNull(),
    productCode: text('product_code').notNull(),
    action: text('action'),
    effect: entitlementEffectEnum('effect').notNull().default('allow'),
    status: entitlementStatusEnum('status').notNull().default('active'),
    startsAt: timestamp('starts_at'),
    expiresAt: timestamp('expires_at'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  (table) => [
    index('tenant_entitlements_tenant_id_idx').on(table.tenantId),
    index('tenant_entitlements_service_name_idx').on(table.serviceName),
  ],
)

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    environmentId: uuid('environment_id')
      .notNull()
      .references(() => environments.id, { onDelete: 'cascade' }),
    status: endUserStatusEnum().notNull().default('active'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  (table) => [
    index('users_tenant_id_idx').on(table.tenantId),
    index('users_environment_id_idx').on(table.environmentId),
    pgPolicy('users_tenant_isolation', {
      for: 'all',
      to: meadowRlsRole,
      using: tenantScopedUsing(table.tenantId),
      withCheck: tenantScopedWithCheck(table.tenantId),
    }),
  ],
)

export const loginAttempts = pgTable(
  'login_attempts',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    environmentId: uuid('environment_id').references(() => environments.id, { onDelete: 'set null' }),
    hydraChallenge: text('hydra_challenge').notNull().unique(),
    hydraClientId: text('hydra_client_id').notNull(),
    status: loginAttemptStatusEnum().notNull().default('pending'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    redirectUrl: text('redirect_url'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [index('login_attempts_user_id_idx').on(table.userId)],
)

// Relations

export const tenantsRelations = relations(tenants, ({ many }) => ({
  sessions: many(sessions),
  applications: many(applications),
  environments: many(environments),
  globalIdentifiers: many(globalIdentifiers),
  tenantEntitlements: many(tenantEntitlements),
  users: many(users),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  tenant: one(tenants, { fields: [sessions.tenantId], references: [tenants.id] }),
}))

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  tenant: one(tenants, { fields: [applications.tenantId], references: [tenants.id] }),
  environments: many(environments),
}))

export const environmentsRelations = relations(environments, ({ one, many }) => ({
  application: one(applications, { fields: [environments.applicationId], references: [applications.id] }),
  tenant: one(tenants, { fields: [environments.tenantId], references: [tenants.id] }),
  users: many(users),
}))

export const globalIdentifiersRelations = relations(globalIdentifiers, ({ one }) => ({
  tenant: one(tenants, { fields: [globalIdentifiers.tenantId], references: [tenants.id] }),
  user: one(users, { fields: [globalIdentifiers.userId], references: [users.id] }),
}))

export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
  environment: one(environments, { fields: [users.environmentId], references: [environments.id] }),
  globalIdentifiers: many(globalIdentifiers),
  loginAttempts: many(loginAttempts),
}))

export const tenantEntitlementsRelations = relations(tenantEntitlements, ({ one }) => ({
  tenant: one(tenants, { fields: [tenantEntitlements.tenantId], references: [tenants.id] }),
}))

export const loginAttemptsRelations = relations(loginAttempts, ({ one }) => ({
  user: one(users, { fields: [loginAttempts.userId], references: [users.id] }),
  environment: one(environments, { fields: [loginAttempts.environmentId], references: [environments.id] }),
}))
