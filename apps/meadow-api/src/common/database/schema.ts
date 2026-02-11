import { pgEnum, pgTable, text, timestamp, uuid, jsonb, index, varchar, unique } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const userStatusEnum = pgEnum('user_status', ['pending', 'approved', 'rejected'])
export const userTypeEnum = pgEnum('user_type', ['god', 'user'])
export const signinRequestStatusEnum = pgEnum('signin_request_status', ['pending', 'completed', 'expired'])
export const loginAttemptStatusEnum = pgEnum('login_attempt_status', ['pending', 'success', 'failed'])

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text('name').notNull().default(''),
    status: userStatusEnum().notNull().default('pending'),
    type: userTypeEnum().notNull().default('user'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
)

export const globalIdentifiers = pgTable(
  'global_identifiers',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    method: varchar('method', { length: 255 }).notNull(),
    namespace: varchar('namespace', { length: 255 }),
    chainId: varchar('chain_id', { length: 255 }),
    fqdn: text('fqdn'),
    scopedIdentifier: text('scoped_identifier').notNull(),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  table => [
    unique('global_identifiers_composite_unique').on(table.method, table.namespace, table.chainId, table.scopedIdentifier),
    index('global_identifiers_user_id_idx').on(table.userId),
    index('global_identifiers_scoped_identifier_idx').on(table.scopedIdentifier),
  ],
)

export const sessions = pgTable(
  'sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [index('sessions_user_id_idx').on(table.userId)],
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
  table => [index('signin_requests_ethereum_address_idx').on(table.ethereumAddress)],
)

export const applications = pgTable(
  'applications',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    hydraClientId: text('hydra_client_id').notNull().unique(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  table => [
    index('applications_user_id_idx').on(table.userId),
  ],
)

export const loginAttempts = pgTable(
  'login_attempts',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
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
  table => [
    index('login_attempts_user_id_idx').on(table.userId),
  ],
)

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  applications: many(applications),
  loginAttempts: many(loginAttempts),
  globalIdentifiers: many(globalIdentifiers),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const applicationsRelations = relations(applications, ({ one }) => ({
  user: one(users, { fields: [applications.userId], references: [users.id] }),
}))

export const loginAttemptsRelations = relations(loginAttempts, ({ one }) => ({
  user: one(users, { fields: [loginAttempts.userId], references: [users.id] }),
}))

export const globalIdentifiersRelations = relations(globalIdentifiers, ({ one }) => ({
  user: one(users, { fields: [globalIdentifiers.userId], references: [users.id] }),
}))
