# Meadow - NX Monorepo Setup Plan

## Context

Meadow is an open-source OIDC provider (similar to Clerk.com) built on Ethereum wallet authentication. It delegates OIDC protocol handling to **Ory Hydra** (eventually via Haven's gatehouse). Meadow acts as:

1. **Login & consent provider** for Hydra - handles user authentication via Ethereum wallet, then reports the result back to Hydra
2. **Management UI** - god user approves/denies users, approved users register OIDC clients
3. **Client registry** - creates/manages OIDC clients in Hydra via its Admin API

Architecture mirrors Haven (`../haven`), where `gatehouse-api` is the Hydra login/consent provider and `harbour-api` is the main platform API. In meadow, both roles live in `meadow-api`.

## Decisions

- **Auth**: Ethereum wallet signatures (ethers.js) for meadow user login
- **UI**: Base UI (`@base-ui/react`) + Tailwind CSS
- **Effect-TS**: Moderate - services use Effect for typed errors/composition; routes and React stay standard TS
- **OIDC**: Delegated to Ory Hydra - meadow is the login/consent provider, NOT a full OIDC server
- **Sessions**: Server-side sessions table in Postgres, httpOnly cookie with session ID (no tokens on frontend)
- **No OOP** - functional patterns throughout

---

## Phase 1: NX Monorepo Scaffolding

Create root workspace config and empty app/lib shells.

### Files

| File | Purpose |
|------|---------|
| `package.json` | Root workspace: `workspaces: ["apps/*", "libs/*"]`, all dependencies |
| `nx.json` | NX plugins: `@nx/js/typescript`, `@nx/eslint/plugin`, `@nx/vite/plugin`, `@nx/react/router-plugin` |
| `tsconfig.base.json` | Base TS config: `strict`, `es2022`, `bundler` resolution, path alias `@meadow/shared-types` |
| `tsconfig.json` | Solution-style, references to apps + libs |
| `eslint.config.mjs` | Root ESLint with `@nx/enforce-module-boundaries` |
| `.prettierrc` | `semi: false`, `singleQuote: true`, `printWidth: 120`, import sorting |
| `.gitignore` | `dist`, `node_modules`, `.nx/cache`, `.env*`, `*.tsbuildinfo` |
| `commitlint.config.js` | Conventional commits |
| `.husky/commit-msg` | Commitlint hook |

### Key Dependencies

**Runtime**: `hono`, `@hono/node-server`, `@hono/zod-validator`, `drizzle-orm`, `pg`, `effect`, `ts-pattern`, `zod`, `jose`, `pino`, `ethers`, `@ory/hydra-client`, `react`, `react-dom`, `@tanstack/react-query`, `@tanstack/react-router`, `@tanstack/react-table`, `@base-ui/react`, `react-hook-form`, `tailwind-merge`, `clsx`

**Dev**: `nx`, `@nx/js`, `@nx/eslint`, `@nx/vite`, `@nx/esbuild`, `@nx/node`, `@nx/react`, `typescript`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `@tanstack/router-plugin`, `drizzle-kit`, `vitest`, `eslint`, `prettier`, `husky`, `tsx`, `dotenv-cli`, `vite-plugin-node-polyfills`

### Directory structure
```
apps/
  meadow-api/
  meadow-web/
libs/
  shared-types/
```

---

## Phase 2: Shared Types Library (`libs/shared-types/`)

### Files
- `package.json` - `@meadow/shared-types`
- `tsconfig.json`, `tsconfig.lib.json`
- `src/index.ts` - barrel export
- `src/user.ts` - `User`, `UserStatus`, `UserType`
- `src/oidc-client.ts` - `OidcClient` (meadow's view of a Hydra client)
- `src/auth.ts` - `SigninRequest`, `Session`

### Key Types
```typescript
type UserStatus = 'pending' | 'approved' | 'rejected'
type UserType = 'god' | 'user'
type User = { id: string; ethereumAddress: string; name: string; status: UserStatus; type: UserType; ... }
type OidcClient = { id: string; userId: string; hydraClientId: string; name: string; redirectUris: string[]; ... }
```

---

## Phase 3: Backend App (`apps/meadow-api/`)

### 3A: Scaffolding

| File | Purpose |
|------|---------|
| `package.json` | NX targets: `build` (esbuild), `serve` (@nx/js:node), `db:generate`, `db:migrate`, `db:seed` |
| `tsconfig.json` | Solution-style, extends root |
| `tsconfig.app.json` | `types: ["node"]` |
| `drizzle.config.ts` | Schema path, PostgreSQL dialect |
| `.env.development` | `DATABASE_URL`, `SESSION_SECRET`, `GOD_ETHEREUM_ADDRESS`, `HYDRA_ADMIN_URL`, `HYDRA_PUBLIC_URL`, `EXTERNAL_URL` |

### 3B: Entry Points

**`src/main.ts`** - Hono `serve()` on port 8787
**`src/app.ts`** - Hono app with CORS (Effect `Match` pattern from Haven), prettyJSON, route mounting:
```
/auth         -> authRoutes      (wallet signin, session management)
/users        -> userRoutes      (user profile)
/clients      -> clientRoutes    (OIDC client management via Hydra Admin API)
/admin        -> adminRoutes     (god user operations)
/hydra        -> hydraRoutes     (login/consent provider endpoints for Hydra)
```

### 3C: Database Layer

**`src/common/database/database.ts`** - Drizzle connection via `drizzle-orm/node-postgres`
**`src/common/database/schema.ts`** - Tables:

Hydra manages all OIDC protocol state (authorization codes, access tokens, refresh tokens, JWKS). Meadow only stores platform-level data:

| Table | Key Columns | Purpose |
|-------|-------------|---------|
| `users` | `id`, `ethereum_address` (unique), `public_key`, `name`, `status` (pending/approved/rejected), `type` (god/user), `metadata`, `created_at`, `modified_at` | Core user registry |
| `sessions` | `id` (uuid, stored in cookie), `user_id` (FK users), `ip_address`, `user_agent`, `expires_at`, `created_at` | Management UI auth (no tokens, just session state) |
| `signin_requests` | `id`, `ethereum_address`, `nonce`, `message`, `status` (pending/completed/expired), `expires_at`, `created_at` | Wallet signature challenges |
| `oidc_clients` | `id`, `user_id` (FK users), `hydra_client_id` (text, unique), `name`, `created_at`, `modified_at` | Ownership mapping: which meadow user owns which Hydra client. Actual client config (redirect_uris, scopes, grant_types) lives in Hydra. |
| `login_attempts` | `id`, `user_id` (FK users, nullable), `hydra_challenge` (text, unique), `hydra_client_id` (text), `status` (pending/success/failed), `ip_address`, `user_agent`, `redirect_url`, `expires_at`, `created_at`, `completed_at` | Audit trail for Hydra login flow (pattern from Haven's gatehouse) |

**`src/common/database/migrate.ts`** - Migration runner
**`src/common/database/seed.ts`** - Seed god user from `GOD_ETHEREUM_ADDRESS` env var

### 3D: Curried Query Functions

Pattern from Haven: `export const getUserById = (db: DatabaseConnection) => async (id: string) => ...`

Files in `src/common/database/queries/`:
- `user.ts` - `getUserById`, `getUserByEthereumAddress`, `insertUser`, `updateUserById`, `getAllUsers`
- `session.ts` - `createSession`, `getSessionById`, `deleteSession`, `deleteSessionsByUserId`, `cleanExpiredSessions`
- `signin.ts` - `insertSigninRequest`, `getSigninRequestById`, `updateSigninRequest`
- `oidcClient.ts` - `insertOidcClient`, `getOidcClientsByUserId`, `getOidcClientByHydraId`, `deleteOidcClient`
- `loginAttempt.ts` - `insertLoginAttempt`, `getLoginAttemptByChallenge`, `updateLoginAttempt`
- `queries.ts` - assembled queries object
- `queries.types.ts` - `DatabaseQueries` interface

### 3E: Infrastructure

| File | Purpose |
|------|---------|
| `src/common/logging/logger.ts` | Pino logger (match Haven pattern) |
| `src/common/config/env.ts` | Zod-validated env config |
| `src/common/constants/error.ts` | Error string constants |
| `src/common/constants/http.ts` | `SUCCESS` constant |
| `src/common/utils/origin.ts` | CORS origin validation |

### 3F: Hydra Client

**`src/common/hydra/client.ts`** - Hydra Admin API client (pattern from Haven's `gatehouse-api/src/common/oidc/`):
```typescript
import { Configuration, OAuth2Api } from '@ory/hydra-client'

export const createHydraAdmin = (adminUrl: string) => {
  const config = new Configuration({ basePath: adminUrl })
  return new OAuth2Api(config)
}

export type HydraAdmin = ReturnType<typeof createHydraAdmin>
```

**`src/common/hydra/oidc.ts`** - Hydra interaction functions (from Haven's `gatehouse-api/src/common/oidc/oidc.ts`):
```typescript
// Accept login after wallet verification
export const acceptLogin = (hydra: HydraAdmin) => (challenge: string, subject: string) =>
  hydra.acceptOAuth2LoginRequest({ loginChallenge: challenge, acceptOAuth2LoginRequest: { subject, remember: false } })

// Accept consent (auto-approve requested scopes)
export const acceptConsent = (hydra: HydraAdmin) => async (challenge: string) => {
  const { data } = await hydra.getOAuth2ConsentRequest({ consentChallenge: challenge })
  return hydra.acceptOAuth2ConsentRequest({
    consentChallenge: challenge,
    acceptOAuth2ConsentRequest: { grant_scope: data.requested_scope, grant_access_token_audience: data.requested_access_token_audience }
  })
}

// Client management via Admin API
export const createClient = (hydra: HydraAdmin) => (clientData: CreateOAuth2ClientBody) =>
  hydra.createOAuth2Client({ oAuth2Client: clientData })

export const deleteClient = (hydra: HydraAdmin) => (clientId: string) =>
  hydra.deleteOAuth2Client({ id: clientId })

export const getClient = (hydra: HydraAdmin) => (clientId: string) =>
  hydra.getOAuth2Client({ id: clientId })

export const updateClient = (hydra: HydraAdmin) => (clientId: string, clientData: Partial<CreateOAuth2ClientBody>) =>
  hydra.setOAuth2Client({ id: clientId, oAuth2Client: clientData })
```

### 3G: Middleware

Pattern from Haven (`src/common/routes/middleware.ts`):

| Middleware | File | Purpose |
|-----------|------|---------|
| `databaseMiddleware` | `src/common/api/middleware/database.middleware.ts` | Sets `db` + `queries` in context |
| `loggerContextMiddleware` | `src/common/api/middleware/logger.middleware.ts` | Sets pino logger in context |
| `sessionMiddleware` | `src/common/api/middleware/session.middleware.ts` | Reads `meadow_session` cookie, loads session from DB, sets `userId` in context |
| `hydraMiddleware` | `src/common/api/middleware/hydra.middleware.ts` | Sets Hydra admin client in context |
| `adminMiddleware` | `src/common/api/middleware/admin.middleware.ts` | Checks `user.type === 'god'` |
| `pinoHttpMiddleware` | `src/common/api/middleware/http.middleware.ts` | Request/response logging |

Hono `Env` type:
```typescript
type Env = {
  Variables: {
    db: { db: DatabaseConnection; queries: DatabaseQueries }
    logger: PinoLogger
    userId?: string
    hydra: HydraAdmin
  }
}
```

**Session flow**: Cookie `meadow_session` contains session UUID (httpOnly, secure, sameSite). `sessionMiddleware` loads session row, checks expiry, sets `userId`. No tokens on frontend.

### 3H: Crypto Utilities

| File | Purpose |
|------|---------|
| `src/common/crypto/ethereum.ts` | `ethers.verifyMessage` for signature verification, SIWE message generation |

Note: No JWT/JWKS utilities needed for meadow itself - Hydra handles all OIDC token signing.

### 3I: Modules (Business Logic)

Each module: `{name}.ts` (service), `{name}.validation.ts` (Zod schemas), `index.ts` (barrel)

**`src/modules/auth/`** - Ethereum wallet signin + session management
- `insertSigninRequest` - generates nonce, builds SIWE message
- `completeSigninRequest` - verifies Ethereum signature, creates/fetches user, creates session, returns session ID
- `destroySession` - deletes session row from DB
- Uses Effect for typed error handling:
```typescript
export const completeSignin = (ctx: ServiceContext) => (input: CompleteSigninInput) =>
  pipe(
    Effect.tryPromise({ try: () => ctx.queries.getSigninRequestById(ctx.db)(input.id), catch: () => new AuthError(...) }),
    Effect.flatMap(request => verifySignature(request, input)),
    Effect.flatMap(() => getOrCreateUser(ctx, input.ethereumAddress)),
    Effect.flatMap(user => createSession(ctx, user.id, input.ip, input.userAgent)),
  )
// Route handler sets: setCookie(c, 'meadow_session', session.id, { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' })
```

**`src/modules/user/`** - User management
- `getUserById`, `getAllUsers`, `updateUserStatus`, `updateUserProfile`

**`src/modules/client/`** - OIDC client management (Hydra Admin API wrapper)
- `createClient` - validates user is approved, calls Hydra Admin API to create client, stores ownership mapping in `oidc_clients`
- `updateClient` - checks ownership, calls Hydra Admin API
- `deleteClient` - checks ownership, calls Hydra Admin API, removes mapping
- `getClientsByUserId` - fetches ownership mappings, enriches with client details from Hydra
- `getClientById` - checks ownership, fetches from Hydra

**`src/modules/hydra/`** - Hydra login/consent provider (pattern from Haven's `gatehouse-api/src/modules/auth/auth.ts`)
- `initiateLogin` - receives Hydra login_challenge, creates login_attempt, returns signin challenge for wallet
- `completeLogin` - after wallet auth succeeds, calls `hydra.acceptOAuth2LoginRequest()` with the user's ethereum address as subject
- `handleConsent` - receives consent_challenge, auto-accepts requested scopes via `hydra.acceptOAuth2ConsentRequest()`
- Uses Effect for the login flow pipeline

### 3J: Routes

| Route file | Endpoints | Middleware |
|-----------|-----------|------------|
| `auth.routes.ts` | `POST /signin`, `POST /signin/:id/complete`, `GET /user`, `POST /logout` | logger, database (complete creates session + sets cookie, logout destroys session) |
| `user.routes.ts` | `GET /users/:id`, `PATCH /users/:id` | + session |
| `client.routes.ts` | `GET /clients`, `POST /clients`, `GET /clients/:id`, `PATCH /clients/:id`, `DELETE /clients/:id` | + session + ownership check (calls Hydra Admin API for actual client data) |
| `admin.routes.ts` | `GET /admin/users`, `PATCH /admin/users/:id/status`, `DELETE /admin/users/:id` | + session + admin |
| `hydra.routes.ts` | `POST /hydra/login` (receive challenge, return wallet auth), `GET /hydra/consent` (auto-accept, redirect) | logger, database, hydra |

---

## Phase 4: Frontend App (`apps/meadow-web/`)

### 4A: Scaffolding

| File | Purpose |
|------|---------|
| `package.json` | `@meadow/meadow-web`, `type: "module"` |
| `tsconfig.json`, `tsconfig.app.json` | JSX react-jsx, reference shared-types |
| `vite.config.ts` | TanStack Router plugin, React, Tailwind, node polyfills (for ethers.js) |
| `index.html` | Standard Vite entry |
| `src/styles.css` | `@import 'tailwindcss'` |
| `src/env.ts` | `import.meta.env` wrapper |

### 4B: Core Infrastructure

**`src/main.tsx`** - Provider stack: `SessionProvider` > `QueryClientProvider` > `RouterProvider`
**`src/router.ts`** - `createRouter({ routeTree, context: { session, queryClient } })`

**`src/common/http/http.ts`** - Curried HTTP client (pattern from Haven):
```typescript
export const httpPost = (fetch: typeof globalThis.fetch) =>
  async <T>(path: string, options?: HttpOptions) => { ... }
// All requests use `credentials: 'include'` to send the session cookie automatically
// No token management on the frontend - session cookie is httpOnly and managed by the browser
```

### 4C: Ethereum Wallet Integration

**`src/common/web3/ethereum.ts`**:
- `connectWallet()` - `BrowserProvider` + `getSigner()` + `getAddress()`
- `signMessage(signer, message)` - `signer.signMessage()`
- `disconnectWallet()` - cleanup

### 4D: Session Context

**`src/common/context/SessionContext.tsx`** - Pattern from Haven's SessionContext, adapted for Ethereum:
```typescript
type Session = { address: string; role: 'god' | 'user'; name: string; id: string; status: string }
// Flow: connectWallet() -> createSigninRequest() -> signMessage() -> completeSignin() (API sets httpOnly cookie) -> fetchCurrentUser() -> setSession()
// No tokens stored on frontend. Session state is hydrated by calling GET /auth/user on mount (cookie sent automatically).
// On 401 response, session is cleared and user redirected to login.
```

### 4E: API Client Functions

| File | Functions |
|------|-----------|
| `src/common/api/auth/` | `createSigninRequest`, `completeSignin` (cookie set by API), `fetchCurrentUser`, `logout` |
| `src/common/api/users/` | `fetchUsers`, `updateUserStatus` |
| `src/common/api/clients/` | `fetchClients`, `createClient`, `updateClient`, `deleteClient` |

Each function wraps `http.get/post/patch/delete` calls. React Query hooks via `useMutation`/`useQuery`.

### 4F: TanStack Query Hooks

**`src/common/queries/queries.ts`** - Query factory functions:
- `queryCurrentUser()`, `queryUsers()`, `queryClients()`

### 4G: Route Guards

- `src/common/guards/auth.guard.ts` - redirect to `/` if unauthenticated
- `src/common/guards/admin.guard.ts` - redirect if not god user

### 4H: Routes (TanStack Router file-based)

```
src/routes/
  __root.tsx              - Header + Outlet
  index.tsx               - Landing/signin page with "Connect Wallet"
  dashboard/
    _layout.tsx           - Dashboard layout + sidebar nav
    _layout/
      index.tsx           - Dashboard home
      clients/
        index.tsx         - OIDC client list table
        new.tsx           - Create client form
        $id.tsx           - Client detail/edit
      account/
        index.tsx         - Profile settings
  admin/
    _layout.tsx           - Admin layout (god only)
    _layout/
      index.tsx           - Admin dashboard
      users/
        index.tsx         - User list with approve/reject actions
```

### 4I: Components (Base UI + Tailwind)

| Component | Purpose |
|-----------|---------|
| `Header/Header.tsx` | App header with wallet connect/disconnect |
| `Navigation/Navigation.tsx` | Dashboard sidebar nav |
| `ConnectWallet/ConnectWallet.tsx` | Ethereum wallet connect button |
| `DataTable/DataTable.tsx` | Generic table using `@tanstack/react-table` |
| `ClientForm/ClientForm.tsx` | OIDC client form (react-hook-form + zod + Base UI): name, redirect URIs, grant types, scopes, token auth method |
| `UserTable/UserTable.tsx` | Admin user table with status actions |

### 4J: Module-Specific Components

```
src/modules/
  oidc/           - OIDC-specific UI (client cards, scope badges, redirect URI list)
  ethereum/       - Wallet-specific UI (address display, network selector, sign prompts)
  admin/          - Admin-specific UI (approval dialogs, user status badges)
```

---

## Phase 5: Hydra Integration (Login/Consent Provider)

Meadow acts as the login & consent provider for Ory Hydra. When an external app initiates an OIDC flow, Hydra delegates authentication to meadow.

**Flow** (mirrors Haven's gatehouse pattern):
1. External app redirects user to Hydra's `/oauth2/auth` endpoint
2. Hydra generates a `login_challenge` and redirects to meadow's login endpoint
3. `POST /hydra/login` receives the challenge, creates a `login_attempt`, and initiates wallet authentication
4. User connects wallet, signs message (standard meadow auth flow)
5. After successful wallet auth, meadow calls `hydra.acceptOAuth2LoginRequest()` with the user's ethereum address as subject
6. Hydra redirects to consent endpoint -> `GET /hydra/consent` auto-accepts all requested scopes
7. Hydra redirects back to external app with authorization code
8. External app exchanges code with Hydra directly for tokens

**Key principle**: Hydra owns all OIDC protocol state (codes, tokens, JWKS, discovery). Meadow only authenticates users and manages consent. The `oidc_clients` table in meadow is only for ownership tracking (which user registered which client). Eventually these endpoints move to Haven's gatehouse.

**Hydra setup** (docker-compose for local dev):
- `hydra` service on ports 4444 (public) and 4445 (admin)
- `URLS_LOGIN=http://localhost:8787/hydra/login`
- `URLS_CONSENT=http://localhost:8787/hydra/consent`
- PostgreSQL as Hydra's persistence backend

---

## Verification

1. **Monorepo**: `npx nx graph` shows dependency graph, `npx nx run-many -t build` builds all
2. **Database**: `npx nx run meadow-api:db:generate && npx nx run meadow-api:db:migrate` creates tables
3. **Backend**: `npx nx serve meadow-api` starts on :8787, `GET /` returns health check
4. **Frontend**: `npx nx dev meadow-web` starts on :4200, renders landing page
5. **Auth flow**: Connect wallet -> sign message -> API sets session cookie -> `GET /auth/user` returns user data -> dashboard loads
6. **Admin flow**: God user sees admin panel, can approve/reject users
7. **OIDC client**: Create client -> meadow calls Hydra Admin API -> client appears in both meadow UI and Hydra
8. **OIDC flow**: External app -> Hydra -> meadow login challenge -> wallet auth -> Hydra consent -> authorization code -> token exchange (all via Hydra)
