import { redirect } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'

import { queryCurrentTenant } from '../queries/queries.js'

export const requireAdmin = async ({ context }: { context: { queryClient: QueryClient } }) => {
  try {
    const tenant = await context.queryClient.ensureQueryData(queryCurrentTenant())
    if (!tenant) throw redirect({ to: '/' })
    if (tenant.type !== 'admin') throw redirect({ to: '/dashboard' })
    return { tenant }
  } catch (err) {
    if ((err as { _isRedirect?: boolean })?._isRedirect) throw err
    throw redirect({ to: '/' })
  }
}
