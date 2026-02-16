import { ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Application } from '@meadow/shared-types'

type WorkspaceState = {
  selectedApplicationId: string | null
  selectedEnvironmentId: string | null
}

type WorkspaceContextValue = WorkspaceState & {
  applications: Application[]
  setApplications: (apps: Application[]) => void
  selectApplication: (id: string) => void
  selectEnvironment: (id: string) => void
}

const STORAGE_KEY = 'meadow_workspace'

const WorkspaceContext = createContext<WorkspaceContextValue>({} as WorkspaceContextValue)

const loadFromStorage = (): WorkspaceState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return { selectedApplicationId: null, selectedEnvironmentId: null }
}

const saveToStorage = (state: WorkspaceState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}

export const WorkspaceProvider = ({ children }: { children: ReactNode }) => {
  const [applications, setApplicationsState] = useState<Application[]>([])
  const [state, setState] = useState<WorkspaceState>(loadFromStorage)

  const updateState = useCallback((next: WorkspaceState) => {
    setState(next)
    saveToStorage(next)
  }, [])

  const setApplications = useCallback(
    (apps: Application[]) => {
      setApplicationsState(apps)

      // Validate current selection against available apps
      const current = loadFromStorage()
      const validApp = apps.find(a => a.id === current.selectedApplicationId)
      if (validApp) {
        const validEnv = validApp.environments?.find(e => e.id === current.selectedEnvironmentId)
        if (validEnv) return // selection is still valid
        // App valid but env invalid — select dev env
        const devEnv = validApp.environments?.find(e => e.type === 'development') ?? validApp.environments?.[0]
        if (devEnv) {
          updateState({ selectedApplicationId: validApp.id, selectedEnvironmentId: devEnv.id })
        }
        return
      }

      // No valid app — auto-select first
      const first = apps[0]
      if (first) {
        const devEnv = first.environments?.find(e => e.type === 'development') ?? first.environments?.[0]
        updateState({
          selectedApplicationId: first.id,
          selectedEnvironmentId: devEnv?.id ?? null,
        })
      } else {
        updateState({ selectedApplicationId: null, selectedEnvironmentId: null })
      }
    },
    [updateState],
  )

  const selectApplication = useCallback(
    (id: string) => {
      const app = applications.find(a => a.id === id)
      if (!app) return
      const devEnv = app.environments?.find(e => e.type === 'development') ?? app.environments?.[0]
      updateState({ selectedApplicationId: id, selectedEnvironmentId: devEnv?.id ?? null })
    },
    [applications, updateState],
  )

  const selectEnvironment = useCallback(
    (id: string) => {
      updateState({ ...state, selectedEnvironmentId: id })
    },
    [state, updateState],
  )

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        applications,
        setApplications,
        selectApplication,
        selectEnvironment,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export const useWorkspace = (): WorkspaceContextValue => {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider')
  return ctx
}
