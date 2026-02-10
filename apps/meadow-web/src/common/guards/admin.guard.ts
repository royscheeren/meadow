import { redirect } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'

import { queryCurrentUser } from '../queries/queries.js'

export const requireAdmin = async ({ context }: { context: { queryClient: QueryClient } }) => {
  try {
    const user = await context.queryClient.ensureQueryData(queryCurrentUser())
    if (!user) throw redirect({ to: '/' })
    if (user.type !== 'god') throw redirect({ to: '/dashboard' })
    return { user }
  } catch (err) {
    if ((err as { _isRedirect?: boolean })?._isRedirect) throw err
    throw redirect({ to: '/' })
  }
}
