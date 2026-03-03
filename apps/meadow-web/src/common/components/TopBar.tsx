import type { Environment } from '@meadow/shared-types'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { useSession } from '../context/SessionContext.js'
import { useWorkspace } from '../context/WorkspaceContext.js'
import { cn } from '../utils/cn.js'
import { Avatar } from './ui/Avatar.js'
import { Badge } from './ui/Badge.js'

type NavLink = { to?: string; label: string; exact?: boolean; disabled?: boolean }

type TopBarProps = {
  brand: string
  navLinks: NavLink[]
  extra?: React.ReactNode
}

function Dropdown({
  trigger,
  children,
  align = 'left',
  triggerClassName,
}: {
  trigger: React.ReactNode
  children: React.ReactNode
  align?: 'left' | 'right'
  triggerClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex items-center gap-1.5 rounded-xl border border-border/70 bg-card/80 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border hover:bg-card',
          triggerClassName,
        )}
      >
        {trigger}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="3 5 6 8 9 5" />
        </svg>
      </button>
      {open && (
        <div
          className={cn(
            'absolute top-full mt-2 z-50 min-w-[180px] rounded-2xl border border-border bg-background/95 p-1 shadow-2xl shadow-black/30 backdrop-blur',
            align === 'right' ? 'right-0' : 'left-0',
          )}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  )
}

const envDotColor: Record<string, string> = {
  development: 'bg-green-400',
  production: 'bg-blue-400',
}

const navIconPaths: Record<string, string> = {
  Overview:
    'M2 3.75C2 2.78 2.78 2 3.75 2h8.5C13.22 2 14 2.78 14 3.75v8.5c0 .97-.78 1.75-1.75 1.75h-8.5A1.75 1.75 0 0 1 2 12.25z M2 7.5h12',
  Applications:
    'M3 3.75A1.75 1.75 0 0 1 4.75 2h6.5A1.75 1.75 0 0 1 13 3.75v8.5A1.75 1.75 0 0 1 11.25 14h-6.5A1.75 1.75 0 0 1 3 12.25z M6 5.25h4 M6 8h4 M6 10.75h2.5',
  Users:
    'M8 8a2.25 2.25 0 1 0 0-4.5A2.25 2.25 0 0 0 8 8m-4.75 5.5a4.75 4.75 0 0 1 9.5 0 M3.5 5.75a1.75 1.75 0 1 0 0-3.5 M2 13a3.5 3.5 0 0 1 2.02-3.17',
  Settings:
    'M8 1.75 9.12 3.2l1.77.3.96 1.52-.58 1.69.58 1.69-.96 1.52-1.77.3L8 14.25l-1.12-1.45-1.77-.3-.96-1.52.58-1.69-.58-1.69.96-1.52 1.77-.3z M8 10.25A2.25 2.25 0 1 0 8 5.75a2.25 2.25 0 0 0 0 4.5',
}

const hierarchyButtonClassName =
  'inline-flex min-h-10 items-center gap-2 rounded-2xl border border-border/70 bg-card/80 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border hover:bg-card'

const hierarchyStaticClassName =
  'inline-flex min-h-10 items-center gap-2 rounded-2xl border border-border/70 bg-card/70 px-3 py-2 text-sm font-medium text-foreground'

const dropdownItemClassName = 'block w-full rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted'

function BrandMark() {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-card/80 p-2 ring-1 ring-border/80">
      {Array.from({ length: 9 }).map((_, index) => (
        <span key={index} className="h-1.5 w-1.5 rounded-full bg-foreground/80" />
      ))}
    </div>
  )
}

function NavIcon({ label }: { label: string }) {
  const path = navIconPaths[label] ?? navIconPaths.Overview

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d={path} />
    </svg>
  )
}

export function TopBar({ brand, navLinks, extra }: TopBarProps) {
  const { session, disconnect } = useSession()
  const navigate = useNavigate()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname
  const { applications, selectedApplicationId, selectedEnvironmentId, selectApplication, selectEnvironment } =
    useWorkspace()

  const pathApplicationId = pathname.match(/^\/dashboard\/applications\/([^/]+)$/)?.[1] ?? null
  const isApplicationContext = Boolean(pathApplicationId) || pathname.startsWith('/dashboard/users')
  const effectiveApplicationId = pathApplicationId ?? selectedApplicationId
  const selectedApp = applications.find((application) => application.id === effectiveApplicationId)
  const selectedEnv =
    selectedApp?.environments?.find((environment) => environment.id === selectedEnvironmentId) ??
    selectedApp?.environments?.find((environment) => environment.type === 'development') ??
    selectedApp?.environments?.[0]
  const sessionLabel = session?.name || `${session?.address.slice(0, 6)}…${session?.address.slice(-4)}`
  const workspaceLabel = session?.name || 'Personal workspace'

  const openApplication = (applicationId: string) => {
    selectApplication(applicationId)
    navigate({
      to: '/dashboard/applications/$id',
      params: { id: applicationId },
    })
  }

  return (
    <header className="relative shrink-0 border-b border-border/80 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-lg font-semibold tracking-tight text-foreground">{brand}</span>
                <Badge variant="neutral" className="bg-muted/70 text-foreground/75">
                  Console
                </Badge>
              </div>
              <p className="truncate text-sm text-muted-foreground">{session?.name || 'Workspace'} workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {extra}
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-card/80 text-muted-foreground transition-colors hover:border-border hover:text-foreground"
            >
              <span className="text-base font-medium">?</span>
            </button>
            {session && (
              <Dropdown
                align="right"
                triggerClassName="rounded-full bg-card/90 pl-2 pr-3"
                trigger={
                  <>
                    <Avatar address={session.address} size="sm" />
                    <span className="max-w-28 truncate">{sessionLabel}</span>
                  </>
                }
              >
                <div className="px-3 py-2">
                  <p className="text-sm font-medium text-foreground">{session.name || 'Workspace owner'}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {session.address.slice(0, 6)}&hellip;{session.address.slice(-4)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={disconnect}
                  className="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-muted"
                >
                  Disconnect
                </button>
              </Dropdown>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Link
                to="/dashboard"
                className={cn(hierarchyStaticClassName, 'transition-colors hover:border-border hover:bg-card/80')}
              >
                <span className="truncate">{workspaceLabel}</span>
                <Badge variant="neutral" className="bg-muted/70 text-foreground/75">
                  Hobby
                </Badge>
              </Link>

              {isApplicationContext && selectedApp && (
                <>
                  <span className="text-muted-foreground/55">/</span>

                  <Dropdown
                    trigger={<span className="max-w-48 truncate">{selectedApp.name}</span>}
                    triggerClassName={hierarchyButtonClassName}
                  >
                    {applications.map((application) => (
                      <button
                        type="button"
                        key={application.id}
                        onClick={() => openApplication(application.id)}
                        className={cn(
                          dropdownItemClassName,
                          application.id === effectiveApplicationId ? 'text-primary' : 'text-foreground',
                        )}
                      >
                        {application.name}
                      </button>
                    ))}
                  </Dropdown>

                  <span className="text-muted-foreground/55">/</span>

                  {selectedEnv ? (
                    <Dropdown
                      trigger={
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              'h-2.5 w-2.5 rounded-full',
                              envDotColor[selectedEnv.type] ?? 'bg-muted-foreground',
                            )}
                          />
                          <span className="capitalize">{selectedEnv.type}</span>
                        </span>
                      }
                      triggerClassName={hierarchyButtonClassName}
                    >
                      {selectedApp.environments?.map((environment: Environment) => (
                        <button
                          type="button"
                          key={environment.id}
                          onClick={() => selectEnvironment(environment.id)}
                          className={cn(
                            'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
                            environment.id === selectedEnv.id ? 'text-primary' : 'text-foreground',
                          )}
                        >
                          <span
                            className={cn(
                              'h-2.5 w-2.5 rounded-full',
                              envDotColor[environment.type] ?? 'bg-muted-foreground',
                            )}
                          />
                          <span className="capitalize">{environment.type}</span>
                        </button>
                      ))}
                    </Dropdown>
                  ) : (
                    <Link
                      to="/dashboard/applications/$id"
                      params={{ id: selectedApp.id }}
                      className={hierarchyButtonClassName}
                    >
                      Add environment
                    </Link>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden rounded-2xl border border-border/70 bg-card/70 px-3 py-2 text-sm text-muted-foreground lg:flex lg:items-center lg:gap-2">
                <span className="text-foreground">Workspace</span>
                <span>{session?.status || 'offline'}</span>
              </div>
              {isApplicationContext && selectedApp ? (
                <Link
                  to="/dashboard/applications/$id"
                  params={{ id: selectedApp.id }}
                  className="inline-flex items-center rounded-2xl border border-border/70 bg-card/80 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border hover:bg-card"
                >
                  Open application
                </Link>
              ) : (
                <Link
                  to="/dashboard/applications/new"
                  className="inline-flex items-center rounded-2xl border border-border/70 bg-card/80 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border hover:bg-card"
                >
                  New application
                </Link>
              )}
            </div>
          </div>

          <nav className="flex min-w-0 items-center gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navLinks.map(({ to, label, exact, disabled }) => {
              const active = !disabled && !!to && (exact ? pathname === to : pathname.startsWith(to))
              const classes = cn(
                'inline-flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-primary/16 text-primary'
                  : disabled
                    ? 'cursor-default text-muted-foreground/55'
                    : 'text-muted-foreground hover:bg-card/80 hover:text-foreground',
              )

              if (disabled || !to) {
                return (
                  <span key={label} className={classes}>
                    <NavIcon label={label} />
                    <span>{label}</span>
                  </span>
                )
              }

              return (
                <Link key={to} to={to} className={classes}>
                  <NavIcon label={label} />
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </div>
    </header>
  )
}
