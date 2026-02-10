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
      patch(`/users/${session?.id}`, { body: { name } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['currentUser'] }),
  })

  if (!session) return null

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Account</h1>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4 text-sm">
        <div>
          <dt className="text-gray-500">Ethereum Address</dt>
          <dd className="mt-0.5 font-mono text-gray-900 text-xs">{session.address}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Status</dt>
          <dd className="mt-0.5 text-gray-900 capitalize">{session.status}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Role</dt>
          <dd className="mt-0.5 text-gray-900 capitalize">{session.role}</dd>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(data => mutation.mutate(data))}
        className="bg-white rounded-lg border border-gray-200 p-6 space-y-4"
      >
        <h2 className="font-medium text-gray-900">Update Profile</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700">Display Name</label>
          <input {...register('name')} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Saving…' : 'Save'}
        </button>
      </form>
    </div>
  )
}
