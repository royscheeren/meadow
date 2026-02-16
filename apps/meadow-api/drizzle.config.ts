import type { Config } from 'drizzle-kit'

export default {
  schema: './src/common/database/schema.ts',
  out: `./drizzle/migrations/${process.env.ENV}`,
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL as string,
  },
} satisfies Config
