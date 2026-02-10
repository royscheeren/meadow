import { fetchCurrentUser } from '../api/auth/index.js'
import { fetchClients } from '../api/clients/index.js'
import { fetchUsers } from '../api/users/index.js'

export const queryCurrentUser = () => ({
  queryKey: ['currentUser'] as const,
  queryFn: fetchCurrentUser,
  retry: false,
})

export const queryUsers = () => ({
  queryKey: ['users'] as const,
  queryFn: fetchUsers,
})

export const queryClients = () => ({
  queryKey: ['clients'] as const,
  queryFn: fetchClients,
})
