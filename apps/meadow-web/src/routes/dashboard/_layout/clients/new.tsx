import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createClient, type CreateClientInput } from '../../../../common/api/clients/index.js'

export const Route = createFileRoute('/dashboard/_layout/clients/new')({
  component: NewClientPage,
})

function NewClientPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { register, handleSubmit, formState: { errors } } = useForm<CreateClientInput>({
    defaultValues: {
      grantTypes: ['authorization_code', 'refresh_token'],
      responseTypes: ['code'],
      scope: 'openid profile email offline_access',
      tokenEndpointAuthMethod: 'client_secret_basic',
    },
  })

  const mutation = useMutation({
    mutationFn: (data: CreateClientInput) => createClient(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] })
      navigate({ to: '/dashboard/clients' })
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
      <h1 className="text-2xl font-semibold text-gray-900">New OIDC Client</h1>

      <form onSubmit={onSubmit} className="space-y-4 bg-white rounded-lg border border-gray-200 p-6">
        <div>
          <label className="block text-sm font-medium text-gray-700">Name</label>
          <input {...register('name', { required: true })} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
          {errors.name && <p className="mt-1 text-xs text-red-600">Required</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Redirect URIs (one per line)</label>
          <textarea {...register('redirectUris' as never, { required: true })} rows={3} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm font-mono" />
          {errors.redirectUris && <p className="mt-1 text-xs text-red-600">Required</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Scope</label>
          <input {...register('scope')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
        </div>

        {mutation.isError && (
          <p className="text-sm text-red-600">{(mutation.error as Error).message}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={mutation.isPending} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
            {mutation.isPending ? 'Creating…' : 'Create Client'}
          </button>
          <button type="button" onClick={() => navigate({ to: '/dashboard/clients' })} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
