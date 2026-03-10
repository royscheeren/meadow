const defaults: Record<string, string> = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://meadow:meadow@localhost:5432/meadow',
  SESSION_SECRET: 'test-session-secret-should-be-at-least-32-characters',
  GOD_ETHEREUM_ADDRESS: '0x0000000000000000000000000000000000000000',
  HYDRA_ADMIN_URL: 'http://localhost:4445',
  HYDRA_PUBLIC_URL: 'http://localhost:4444',
  EXTERNAL_URL: 'http://localhost:6767',
  LOG_LEVEL: 'error',
}

for (const [key, value] of Object.entries(defaults)) {
  if (!process.env[key]) process.env[key] = value
}
