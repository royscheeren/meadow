import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { deleteApplication, fetchApplicationById } from '../../../../common/api/applications/index.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id')({
  component: ApplicationDetailPage,
})

function ApplicationDetailPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: application, isLoading } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationById(id),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteApplication(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      navigate({ to: '/dashboard/applications' })
    },
  })

  if (isLoading) return <p className="text-muted-foreground">Loading…</p>
  if (!application) return <p className="text-muted-foreground">Application not found.</p>

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">{application.name}</h1>
        <button
          onClick={() => { if (confirm('Delete this application?')) deleteMutation.mutate() }}
          className="px-3 py-1.5 text-sm text-destructive border border-destructive/30 rounded-lg hover:bg-destructive/10"
        >
          Delete
        </button>
      </div>

      <div className="bg-card rounded-lg border border-border p-6 space-y-4 text-sm">
        <Row label="Client ID" value={application.hydraClientId} mono />
        <Row label="Redirect URIs" value={application.redirectUris.join('\n')} mono />
        <Row label="Grant Types" value={application.grantTypes.join(', ')} />
        <Row label="Scope" value={application.scope} />
        <Row label="Token Auth Method" value={application.tokenEndpointAuthMethod} />
      </div>
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`mt-0.5 text-foreground whitespace-pre-wrap ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  )
}
