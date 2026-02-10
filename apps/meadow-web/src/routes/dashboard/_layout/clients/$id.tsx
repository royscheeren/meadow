import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { deleteClient, fetchClientById, updateClient } from '../../../../common/api/clients/index.js'

export const Route = createFileRoute('/dashboard/_layout/clients/$id')({
  component: ClientDetailPage,
})

function ClientDetailPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: client, isLoading } = useQuery({
    queryKey: ['clients', id],
    queryFn: () => fetchClientById(id),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteClient(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] })
      navigate({ to: '/dashboard/clients' })
    },
  })

  if (isLoading) return <p className="text-gray-400">Loading…</p>
  if (!client) return <p className="text-gray-500">Client not found.</p>

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">{client.name}</h1>
        <button
          onClick={() => { if (confirm('Delete this client?')) deleteMutation.mutate() }}
          className="px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
        >
          Delete
        </button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4 text-sm">
        <Row label="Client ID" value={client.hydraClientId} mono />
        <Row label="Redirect URIs" value={client.redirectUris.join('\n')} mono />
        <Row label="Grant Types" value={client.grantTypes.join(', ')} />
        <Row label="Scope" value={client.scope} />
        <Row label="Token Auth Method" value={client.tokenEndpointAuthMethod} />
      </div>
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className={`mt-0.5 text-gray-900 whitespace-pre-wrap ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  )
}
