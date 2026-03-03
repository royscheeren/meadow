import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import {
  deleteApplication,
  fetchApplicationById,
  updateApplication,
} from '../../../../common/api/applications/index.js'
import { Button } from '../../../../common/components/ui/Button.js'
import { Input } from '../../../../common/components/ui/Input.js'
import { useWorkspace } from '../../../../common/context/WorkspaceContext.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id')({
  component: ApplicationLayout,
})

function ApplicationLayout() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const { selectedApplicationId, selectApplication } = useWorkspace()

  const { data: application, isLoading } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationById(id),
  })

  useEffect(() => {
    if (selectedApplicationId !== id) {
      selectApplication(id)
    }
  }, [id, selectedApplicationId, selectApplication])

  const deleteMutation = useMutation({
    mutationFn: () => deleteApplication(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      navigate({ to: '/dashboard/applications' })
    },
  })

  if (isLoading) return <p className="text-muted-foreground">Loading&hellip;</p>
  if (!application) return <p className="text-muted-foreground">Application not found.</p>

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 border-b border-border/80 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary/80">Application</p>
          {isEditing ? (
            <EditableName appId={id} currentName={application.name} />
          ) : (
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground">{application.name}</h1>
          )}
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Manage environments, OIDC configuration, and application users inside the application workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => setIsEditing((prev) => !prev)}>
            {isEditing ? 'Done' : 'Edit'}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (confirm('Delete this application?')) deleteMutation.mutate()
            }}
          >
            Delete
          </Button>
        </div>
      </section>

      <Outlet />
    </div>
  )
}

function EditableName({ appId, currentName }: { appId: string; currentName: string }) {
  const qc = useQueryClient()
  const [name, setName] = useState(currentName)

  const mutation = useMutation({
    mutationFn: (newName: string) => updateApplication(appId, { name: newName }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications', appId] })
      qc.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  return (
    <div className="flex items-center gap-2">
      <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11 text-4xl font-semibold" />
      <Button
        size="sm"
        disabled={mutation.isPending || name === currentName || !name.trim()}
        onClick={() => mutation.mutate(name)}
      >
        {mutation.isPending ? 'Saving...' : 'Save'}
      </Button>
    </div>
  )
}
