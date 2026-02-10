import { pgEnum, pgTable, text, timestamp, uuid, jsonb, index, unique } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const userStatusEnum = pgEnum('user_status', ['pending', 'approved', 'rejected'])
export const userTypeEnum = pgEnum('user_type', ['god', 'user'])
export const signinRequestStatusEnum = pgEnum('signin_request_status', ['pending', 'completed', 'expired'])
export const loginAttemptStatusEnum = pgEnum('login_attempt_status', ['pending', 'success', 'failed'])

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    ethereumAddress: text('ethereum_address').notNull().unique(),
    publicKey: text('public_key'),
    name: text('name').notNull().default(''),
    status: userStatusEnum().notNull().default('pending'),
    type: userTypeEnum().notNull().default('user'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    modifiedAt: timestamp('modified_at').defaultNow().notNull(),
  },
  table => [index('users_ethereum_address_idx').on(table.ethereumAddress)],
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

export const oidcClients = pgTable(
  'oidc_clients',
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
    index('oidc_clients_user_id_idx').on(table.userId),
    unique('oidc_clients_hydra_client_id_unique').on(table.hydraClientId),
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
    unique('login_attempts_hydra_challenge_unique').on(table.hydraChallenge),
  ],
)

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  oidcClients: many(oidcClients),
  loginAttempts: many(loginAttempts),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const oidcClientsRelations = relations(oidcClients, ({ one }) => ({
  user: one(users, { fields: [oidcClients.userId], references: [users.id] }),
}))

export const loginAttemptsRelations = relations(loginAttempts, ({ one }) => ({
  user: one(users, { fields: [loginAttempts.userId], references: [users.id] }),
}))
