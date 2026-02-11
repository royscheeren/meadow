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
  deleteApplication,
  getApplicationByHydraId,
  getApplicationsByUserId,
  insertApplication,
} from './application.js'
import { getAllUsers, getUserById, getUserByScopedIdentifier, insertUser, updateUserById } from './user.js'
import { getGlobalIdentifiersByUserId, insertGlobalIdentifier } from './globalIdentifier.js'

export type DatabaseQueries = {
  getUserById: (db: DatabaseConnection) => ReturnType<typeof getUserById>
  getUserByScopedIdentifier: (db: DatabaseConnection) => ReturnType<typeof getUserByScopedIdentifier>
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
  insertApplication: (db: DatabaseConnection) => ReturnType<typeof insertApplication>
  getApplicationsByUserId: (db: DatabaseConnection) => ReturnType<typeof getApplicationsByUserId>
  getApplicationByHydraId: (db: DatabaseConnection) => ReturnType<typeof getApplicationByHydraId>
  deleteApplication: (db: DatabaseConnection) => ReturnType<typeof deleteApplication>
  insertLoginAttempt: (db: DatabaseConnection) => ReturnType<typeof insertLoginAttempt>
  getLoginAttemptByChallenge: (db: DatabaseConnection) => ReturnType<typeof getLoginAttemptByChallenge>
  updateLoginAttempt: (db: DatabaseConnection) => ReturnType<typeof updateLoginAttempt>
  insertGlobalIdentifier: (db: DatabaseConnection) => ReturnType<typeof insertGlobalIdentifier>
  getGlobalIdentifiersByUserId: (db: DatabaseConnection) => ReturnType<typeof getGlobalIdentifiersByUserId>
}
