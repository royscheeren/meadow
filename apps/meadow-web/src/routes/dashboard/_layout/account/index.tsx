import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'

import { Badge } from '../../../../common/components/ui/Badge.js'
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
    mutationFn: ({ name }: { name: string }) => patch(`/tenants/${session?.id}`, { body: { name } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['currentTenant'] }),
  })

  if (!session) return null

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary/80">Settings</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground">Workspace settings</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Keep the workspace identity consistent with the new header-based console and review core tenant metadata.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Role</p>
            <p className="mt-3 text-lg font-semibold capitalize text-foreground">{session.role}</p>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Status</p>
            <div className="mt-3">
              <Badge variant={session.status === 'approved' ? 'approved' : 'pending'}>{session.status}</Badge>
            </div>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4 col-span-2 sm:col-span-1">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Tenant</p>
            <p className="mt-3 font-mono text-sm text-foreground">{session.id.slice(0, 8)}&hellip;</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[28px] border border-border/80 bg-card/75 p-6 shadow-2xl shadow-black/20">
          <h2 className="text-xl font-semibold text-foreground">Workspace identity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Core account information surfaced in the top bar and tenant session.
          </p>

          <dl className="mt-6 space-y-5 text-sm">
            <div>
              <dt className="text-muted-foreground">Display name</dt>
              <dd className="mt-1 text-base text-foreground">{session.name || 'Unnamed workspace'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Ethereum address</dt>
              <dd className="mt-1 break-all font-mono text-xs text-foreground">{session.address}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="mt-1 capitalize text-foreground">{session.role}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Approval state</dt>
              <dd className="mt-1 capitalize text-foreground">{session.status}</dd>
            </div>
          </dl>
        </div>

        <form
          onSubmit={handleSubmit((data) => mutation.mutate(data))}
          className="rounded-[28px] border border-border/80 bg-card/75 p-6 shadow-2xl shadow-black/20"
        >
          <h2 className="text-xl font-semibold text-foreground">Update profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Changes here update the workspace label shown across the dashboard.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground">Display name</label>
              <input
                {...register('name')}
                className="mt-2 w-full rounded-2xl border border-input bg-background/60 px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
              />
            </div>

            {mutation.isError && <p className="text-sm text-destructive">{(mutation.error as Error).message}</p>}

            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex items-center rounded-2xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {mutation.isPending ? 'Saving\u2026' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
