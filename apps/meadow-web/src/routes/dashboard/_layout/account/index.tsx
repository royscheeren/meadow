import { createFileRoute } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useSession } from '../../../../common/context/SessionContext.js'
import { httpPatch } from '../../../../common/http/http.js'

export const Route = createFileRoute('/dashboard/_layout/account/')({
  component: AccountPage,
})

const patch = httpPatch(globalThis.fetch)

function AccountPage() {
  const { session } = useSession()
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm({ defaultValues: { name: session?.name ?? '' } })

  const mutation = useMutation({
    mutationFn: ({ name }: { name: string }) =>
      patch(`/tenants/${session?.id}`, { body: { name } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['currentTenant'] }),
  })

  if (!session) return null

  return (
    <div className="w-full max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-semibold text-foreground">Account</h1>

      <div className="rounded-lg border border-border bg-card p-6 space-y-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Ethereum Address</dt>
          <dd className="mt-0.5 font-mono text-foreground text-xs">{session.address}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="mt-0.5 text-foreground capitalize">{session.status}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Role</dt>
          <dd className="mt-0.5 text-foreground capitalize">{session.role}</dd>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(data => mutation.mutate(data))}
        className="rounded-lg border border-border bg-card p-6 space-y-4"
      >
        <h2 className="font-medium text-foreground">Update Profile</h2>
        <div>
          <label className="block text-sm font-medium text-foreground">Display Name</label>
          <input {...register('name')} className="mt-1 w-full rounded border border-input bg-card text-foreground px-3 py-2 text-sm" />
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          {mutation.isPending ? 'Saving\u2026' : 'Save'}
        </button>
      </form>
    </div>
  )
}
