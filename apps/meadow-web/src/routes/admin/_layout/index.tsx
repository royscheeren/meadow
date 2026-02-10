import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'

import { queryUsers } from '../../../common/queries/queries.js'

export const Route = createFileRoute('/admin/_layout/')({
  component: AdminOverview,
})

function AdminOverview() {
  const { data: users } = useQuery(queryUsers())

  const pending = users?.filter(u => u.status === 'pending').length ?? 0
  const approved = users?.filter(u => u.status === 'approved').length ?? 0

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Overview</h1>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <p className="text-3xl font-bold text-gray-900">{approved}</p>
          <p className="mt-1 text-sm text-gray-500">Approved users</p>
        </div>
        <div className="bg-white rounded-lg border border-yellow-200 p-6">
          <p className="text-3xl font-bold text-yellow-600">{pending}</p>
          <p className="mt-1 text-sm text-gray-500">Pending approval</p>
          {pending > 0 && (
            <Link to="/admin/users" className="mt-2 text-xs text-indigo-600 hover:underline">
              Review →
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
