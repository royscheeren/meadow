import { createConfig, getTotals, lint } from '@redocly/openapi-core'

const config = await createConfig({
  styleguide: {
    extends: ['recommended'],
  },
})

const problems = await lint({ ref: 'apps/meadow-docs/public/openapi.yaml', config })
const totals = getTotals(problems)

for (const p of problems) {
  const loc = p.location?.[0]
  const where = loc ? `${loc.source}:${loc.pointer}` : 'unknown'
  console.log(`${p.severity.toUpperCase()} ${where} - ${p.ruleId}: ${p.message}`)
}

console.log(`TOTAL errors=${totals.errors} warnings=${totals.warnings} ignored=${totals.ignored}`)

if (totals.errors > 0) {
  process.exit(1)
}
