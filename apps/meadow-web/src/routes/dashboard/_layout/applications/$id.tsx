import { useState } from 'react'
import { createFileRoute, Link, Outlet, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { deleteApplication, fetchApplicationById, updateApplication } from '../../../../common/api/applications/index.js'
import { Button } from '../../../../common/components/ui/Button.js'
import { Input } from '../../../../common/components/ui/Input.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id')({
  component: ApplicationLayout,
})

const tabs = [
  { to: '/dashboard/applications/$id', label: 'Settings', exact: true },
  { to: '/dashboard/applications/$id/users', label: 'Users' },
] as const

function ApplicationLayout() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)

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

  if (isLoading) return <p className="text-muted-foreground">Loading&hellip;</p>
  if (!application) return <p className="text-muted-foreground">Application not found.</p>

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        {isEditing ? (
          <EditableName appId={id} currentName={application.name} />
        ) : (
          <h1 className="text-2xl font-semibold text-foreground">{application.name}</h1>
        )}
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing(prev => !prev)}
          >
            {isEditing ? 'Done' : 'Edit'}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => { if (confirm('Delete this application?')) deleteMutation.mutate() }}
          >
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[180px_minmax(0,1fr)] items-start">
        <aside className="lg:sticky lg:top-0 h-fit">
          <nav className="space-y-1">
            {tabs.map(tab => (
              <Link
                key={tab.label}
                to={tab.to}
                params={{ id }}
                activeOptions={{ exact: 'exact' in tab ? tab.exact : false }}
                className="block px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                activeProps={{ className: 'block px-3 py-2 text-sm font-medium text-foreground' }}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </aside>

        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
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
      <Input
        value={name}
        onChange={e => setName(e.target.value)}
        className="text-2xl font-semibold h-10"
      />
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
