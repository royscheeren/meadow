import { useEffect, useRef, useState } from 'react'
import type { Environment } from '@meadow/shared-types'

import { useWorkspace } from '../context/WorkspaceContext.js'
import { useSession } from '../context/SessionContext.js'
import { Badge } from './ui/Badge.js'
import { cn } from '../utils/cn.js'

function Dropdown({
  trigger,
  children,
  align = 'left',
}: {
  trigger: React.ReactNode
  children: React.ReactNode
  align?: 'left' | 'right'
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
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md text-sm font-medium text-foreground hover:bg-muted transition-colors"
      >
        {trigger}
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 5 6 8 9 5" />
        </svg>
      </button>
      {open && (
        <div
          className={cn(
            'absolute top-full mt-1 z-50 min-w-[180px] rounded-lg border border-border bg-background shadow-lg py-1',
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

export function TopBar() {
  const { session } = useSession()
  const {
    applications,
    selectedApplicationId,
    selectedEnvironmentId,
    selectApplication,
    selectEnvironment,
  } = useWorkspace()

  const selectedApp = applications.find(a => a.id === selectedApplicationId)
  const selectedEnv = selectedApp?.environments?.find(e => e.id === selectedEnvironmentId)

  return (
    <div className="flex items-center gap-1 h-11 px-4 border-b border-border bg-background shrink-0">
      {/* Workspace segment */}
      <div className="flex items-center gap-2 px-2 py-1 text-sm font-medium text-foreground">
        <span>{session?.name || 'Workspace'}</span>
        <Badge variant="neutral">Hobby</Badge>
      </div>

      {selectedApp && (
        <>
          <span className="text-muted-foreground text-sm">/</span>

          {/* Application dropdown */}
          <Dropdown trigger={<span>{selectedApp.name}</span>}>
            {applications.map(app => (
              <button
                key={app.id}
                onClick={() => selectApplication(app.id)}
                className={cn(
                  'block w-full text-left px-3 py-1.5 text-sm hover:bg-muted transition-colors',
                  app.id === selectedApplicationId ? 'text-primary font-medium' : 'text-foreground',
                )}
              >
                {app.name}
              </button>
            ))}
          </Dropdown>

          {selectedEnv && (
            <>
              <span className="text-muted-foreground text-sm">/</span>

              {/* Environment dropdown */}
              <Dropdown
                trigger={
                  <span className="flex items-center gap-1.5">
                    <span className={cn('w-2 h-2 rounded-full', envDotColor[selectedEnv.type] ?? 'bg-muted-foreground')} />
                    {selectedEnv.type}
                  </span>
                }
              >
                {selectedApp.environments?.map((env: Environment) => (
                  <button
                    key={env.id}
                    onClick={() => selectEnvironment(env.id)}
                    className={cn(
                      'flex items-center gap-2 w-full text-left px-3 py-1.5 text-sm hover:bg-muted transition-colors',
                      env.id === selectedEnvironmentId ? 'text-primary font-medium' : 'text-foreground',
                    )}
                  >
                    <span className={cn('w-2 h-2 rounded-full', envDotColor[env.type] ?? 'bg-muted-foreground')} />
                    {env.type}
                  </button>
                ))}
              </Dropdown>
            </>
          )}
        </>
      )}
    </div>
  )
}
