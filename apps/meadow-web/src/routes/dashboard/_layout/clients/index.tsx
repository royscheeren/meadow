import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'

import { queryClients } from '../../../../common/queries/queries.js'

export const Route = createFileRoute('/dashboard/_layout/clients/')({
  component: ClientsPage,
})

function ClientsPage() {
  const { data: clients, isLoading } = useQuery(queryClients())

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">OIDC Clients</h1>
        <Link
          to="/dashboard/clients/new"
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          New Client
        </Link>
      </div>

      {isLoading ? (
        <p className="text-gray-400">Loading…</p>
      ) : !clients?.length ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <p className="text-gray-500">No OIDC clients yet.</p>
          <Link to="/dashboard/clients/new" className="mt-2 text-sm text-indigo-600 hover:underline">
            Create your first client
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map(client => (
            <Link
              key={client.id}
              to="/dashboard/clients/$id"
              params={{ id: client.hydraClientId }}
              className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-indigo-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">{client.name}</span>
                <span className="text-xs text-gray-400 font-mono">{client.hydraClientId}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
