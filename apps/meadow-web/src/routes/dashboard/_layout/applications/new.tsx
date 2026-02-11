import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createApplication, type CreateApplicationInput } from '../../../../common/api/applications/index.js'

export const Route = createFileRoute('/dashboard/_layout/applications/new')({
  component: NewApplicationPage,
})

function NewApplicationPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { register, handleSubmit, formState: { errors } } = useForm<CreateApplicationInput>({
    defaultValues: {
      grantTypes: ['authorization_code', 'refresh_token'],
      responseTypes: ['code'],
      scope: 'openid profile email offline_access',
      tokenEndpointAuthMethod: 'client_secret_basic',
    },
  })

  const mutation = useMutation({
    mutationFn: (data: CreateApplicationInput) => createApplication(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      navigate({ to: '/dashboard/applications' })
    },
  })

  const onSubmit = handleSubmit(data => {
    const redirectUris = (data.redirectUris as unknown as string)
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
    mutation.mutate({ ...data, redirectUris })
  })

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold text-foreground">New Application</h1>

      <form onSubmit={onSubmit} className="space-y-4 bg-card rounded-lg border border-border p-6">
        <div>
          <label className="block text-sm font-medium text-foreground">Name</label>
          <input {...register('name', { required: true })} className="mt-1 w-full rounded border border-input bg-card text-foreground px-3 py-2 text-sm" />
          {errors.name && <p className="mt-1 text-xs text-red-600">Required</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground">Redirect URIs (one per line)</label>
          <textarea {...register('redirectUris' as never, { required: true })} rows={3} className="mt-1 w-full rounded border border-input bg-card text-foreground px-3 py-2 text-sm font-mono" />
          {errors.redirectUris && <p className="mt-1 text-xs text-red-600">Required</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground">Scope</label>
          <input {...register('scope')} className="mt-1 w-full rounded border border-input bg-card text-foreground px-3 py-2 text-sm" />
        </div>

        {mutation.isError && (
          <p className="text-sm text-red-600">{(mutation.error as Error).message}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={mutation.isPending} className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50">
            {mutation.isPending ? 'Creating…' : 'Create Application'}
          </button>
          <button type="button" onClick={() => navigate({ to: '/dashboard/applications' })} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
