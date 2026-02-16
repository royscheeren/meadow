import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Environment } from '@meadow/shared-types'

import { deleteApplication, fetchApplicationById } from '../../../../common/api/applications/index.js'
import { createEnvironment } from '../../../../common/api/environments/index.js'
import { Button } from '../../../../common/components/ui/Button.js'
import { Badge } from '../../../../common/components/ui/Badge.js'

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

  const addProdMutation = useMutation({
    mutationFn: () => createEnvironment(id, { type: 'production' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications', id] })
      qc.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  if (isLoading) return <p className="text-muted-foreground">Loading&hellip;</p>
  if (!application) return <p className="text-muted-foreground">Application not found.</p>

  const hasProd = application.environments?.some((e: Environment) => e.type === 'production')

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">{application.name}</h1>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => { if (confirm('Delete this application?')) deleteMutation.mutate() }}
        >
          Delete
        </Button>
      </div>

      {/* Environments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <h2 className="text-lg font-medium text-foreground">Environments</h2>
          {!hasProd && (
            <Button
              size="sm"
              onClick={() => addProdMutation.mutate()}
              disabled={addProdMutation.isPending}
            >
              {addProdMutation.isPending ? 'Adding...' : 'Add Production'}
            </Button>
          )}
        </div>

        {application.environments?.map((env: Environment) => (
          <div key={env.id} className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant={env.type}>{env.type}</Badge>
            </div>

            <div className="space-y-2 text-sm">
              <Row label="Client ID" value={env.hydraClientId} mono />
              {env.client_secret && <Row label="Client Secret" value={env.client_secret} mono />}
              <Row label="Redirect URIs" value={env.redirect_uris?.join('\n') || '\u2014'} mono />
              <Row label="Post-Logout Redirect URIs" value={env.post_logout_redirect_uris?.join('\n') || '\u2014'} mono />
              <Row label="Grant Types" value={env.grant_types?.join(', ') || '\u2014'} />
              <Row label="Response Types" value={env.response_types?.join(', ') || '\u2014'} />
              <Row label="Scope" value={env.scope || '\u2014'} />
              <Row label="Token Auth Method" value={env.token_endpoint_auth_method || '\u2014'} />
              <Row label="Allowed CORS Origins" value={env.allowed_cors_origins?.join('\n') || '\u2014'} mono />
            </div>
          </div>
        ))}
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
