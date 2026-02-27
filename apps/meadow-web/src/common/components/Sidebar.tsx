import { Link, useRouterState } from '@tanstack/react-router'
import { useState } from 'react'

import { useSession } from '../context/SessionContext.js'
import { Avatar } from './ui/Avatar.js'
import { cn } from '../utils/cn.js'

type NavLink = { to: string; label: string; exact?: boolean }

type SidebarProps = {
  brand: string
  navLinks: NavLink[]
  extra?: React.ReactNode
}

export function Sidebar({ brand, navLinks, extra }: SidebarProps) {
  const { session, disconnect } = useSession()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname
  const [collapsed, setCollapsed] = useState(false)
  const isAccountActive = pathname.startsWith('/dashboard/account')

  return (
    <aside
      className={cn(
        'flex flex-col h-full border-r border-border bg-background transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-56',
      )}
    >
      {/* Top: logo + collapse toggle */}
      <div className={cn('flex items-center gap-3 px-4 py-5', collapsed && 'justify-center px-0')}>
        {!collapsed && <span className="text-lg font-semibold text-foreground truncate">{brand}</span>}
        <button
          onClick={() => setCollapsed(c => !c)}
          className={cn(
            'text-muted-foreground hover:text-foreground transition-colors',
            collapsed ? 'mx-auto' : 'ml-auto',
          )}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {collapsed ? (
              <polyline points="6 3 11 8 6 13" />
            ) : (
              <polyline points="10 3 5 8 10 13" />
            )}
          </svg>
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {navLinks.map(({ to, label, exact }) => {
          const active = exact ? pathname === to : pathname.startsWith(to)
          return (
            <Link
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={cn(
                'block rounded-md text-sm font-medium truncate',
                collapsed ? 'px-2 py-2 text-center' : 'px-3 py-2',
                active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {collapsed ? label.charAt(0) : label}
            </Link>
          )
        })}
        {extra}
      </nav>

      {/* Bottom: account */}
      {session && (
        <div className={cn('border-t border-border p-3', collapsed && 'flex flex-col items-center')}>
          {collapsed ? (
            <Link to="/dashboard/account" title="Account">
              <Avatar address={session.address} size="sm" />
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <Avatar address={session.address} />
              <div className="min-w-0 flex-1">
                <Link
                  to="/dashboard/account"
                  className={cn(
                    'block text-sm truncate font-mono transition-colors',
                    isAccountActive ? 'text-primary' : 'text-foreground hover:text-primary',
                  )}
                >
                  {session.address.slice(0, 6)}&hellip;{session.address.slice(-4)}
                </Link>
                <button
                  onClick={disconnect}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Disconnect
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
