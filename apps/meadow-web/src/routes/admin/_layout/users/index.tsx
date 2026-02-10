import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { updateUserStatus } from '../../../../common/api/users/index.js'
import { queryUsers } from '../../../../common/queries/queries.js'

export const Route = createFileRoute('/admin/_layout/users/')({
  component: AdminUsersPage,
})

const statusBadge: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
}

function AdminUsersPage() {
  const qc = useQueryClient()
  const { data: users, isLoading } = useQuery(queryUsers())

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      updateUserStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })

  if (isLoading) return <p className="text-gray-400">Loading…</p>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Users</h1>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {['Address', 'Name', 'Status', 'Type', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users?.map(user => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-mono text-xs text-gray-700">
                  {user.ethereumAddress.slice(0, 8)}…{user.ethereumAddress.slice(-6)}
                </td>
                <td className="px-4 py-3 text-gray-900">{user.name || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge[user.status]}`}>
                    {user.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 capitalize">{user.type}</td>
                <td className="px-4 py-3 space-x-2">
                  {user.type !== 'god' && (
                    <>
                      {user.status !== 'approved' && (
                        <button
                          onClick={() => mutation.mutate({ id: user.id, status: 'approved' })}
                          className="text-xs text-green-600 hover:underline"
                        >
                          Approve
                        </button>
                      )}
                      {user.status !== 'rejected' && (
                        <button
                          onClick={() => mutation.mutate({ id: user.id, status: 'rejected' })}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Reject
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
