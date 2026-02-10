import { DatabaseConnection } from '../database.js'
import {
  cleanExpiredSessions,
  createSession,
  deleteSession,
  deleteSessionsByUserId,
  getSessionById,
} from './session.js'
import { getSigninRequestById, insertSigninRequest, updateSigninRequest } from './signin.js'
import { getLoginAttemptByChallenge, insertLoginAttempt, updateLoginAttempt } from './loginAttempt.js'
import {
  deleteOidcClient,
  getOidcClientByHydraId,
  getOidcClientsByUserId,
  insertOidcClient,
} from './oidcClient.js'
import { getAllUsers, getUserByEthereumAddress, getUserById, insertUser, updateUserById } from './user.js'

export type DatabaseQueries = {
  getUserById: (db: DatabaseConnection) => ReturnType<typeof getUserById>
  getUserByEthereumAddress: (db: DatabaseConnection) => ReturnType<typeof getUserByEthereumAddress>
  insertUser: (db: DatabaseConnection) => ReturnType<typeof insertUser>
  updateUserById: (db: DatabaseConnection) => ReturnType<typeof updateUserById>
  getAllUsers: (db: DatabaseConnection) => ReturnType<typeof getAllUsers>
  createSession: (db: DatabaseConnection) => ReturnType<typeof createSession>
  getSessionById: (db: DatabaseConnection) => ReturnType<typeof getSessionById>
  deleteSession: (db: DatabaseConnection) => ReturnType<typeof deleteSession>
  deleteSessionsByUserId: (db: DatabaseConnection) => ReturnType<typeof deleteSessionsByUserId>
  cleanExpiredSessions: (db: DatabaseConnection) => ReturnType<typeof cleanExpiredSessions>
  insertSigninRequest: (db: DatabaseConnection) => ReturnType<typeof insertSigninRequest>
  getSigninRequestById: (db: DatabaseConnection) => ReturnType<typeof getSigninRequestById>
  updateSigninRequest: (db: DatabaseConnection) => ReturnType<typeof updateSigninRequest>
  insertOidcClient: (db: DatabaseConnection) => ReturnType<typeof insertOidcClient>
  getOidcClientsByUserId: (db: DatabaseConnection) => ReturnType<typeof getOidcClientsByUserId>
  getOidcClientByHydraId: (db: DatabaseConnection) => ReturnType<typeof getOidcClientByHydraId>
  deleteOidcClient: (db: DatabaseConnection) => ReturnType<typeof deleteOidcClient>
  insertLoginAttempt: (db: DatabaseConnection) => ReturnType<typeof insertLoginAttempt>
  getLoginAttemptByChallenge: (db: DatabaseConnection) => ReturnType<typeof getLoginAttemptByChallenge>
  updateLoginAttempt: (db: DatabaseConnection) => ReturnType<typeof updateLoginAttempt>
}
