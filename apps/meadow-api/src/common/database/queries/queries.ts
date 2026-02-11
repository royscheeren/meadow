import { cleanExpiredSessions, createSession, deleteSession, deleteSessionsByUserId, getSessionById } from './session.js'
import { getSigninRequestById, insertSigninRequest, updateSigninRequest } from './signin.js'
import { getLoginAttemptByChallenge, insertLoginAttempt, updateLoginAttempt } from './loginAttempt.js'
import { deleteApplication, getApplicationByHydraId, getApplicationsByUserId, insertApplication } from './application.js'
import { getAllUsers, getUserById, getUserByScopedIdentifier, insertUser, updateUserById } from './user.js'
import { getGlobalIdentifiersByUserId, insertGlobalIdentifier } from './globalIdentifier.js'
import { DatabaseQueries } from './queries.types.js'

export const queries: DatabaseQueries = {
  getUserById,
  getUserByScopedIdentifier,
  insertUser,
  updateUserById,
  getAllUsers,
  createSession,
  getSessionById,
  deleteSession,
  deleteSessionsByUserId,
  cleanExpiredSessions,
  insertSigninRequest,
  getSigninRequestById,
  updateSigninRequest,
  insertApplication,
  getApplicationsByUserId,
  getApplicationByHydraId,
  deleteApplication,
  insertLoginAttempt,
  getLoginAttemptByChallenge,
  updateLoginAttempt,
  insertGlobalIdentifier,
  getGlobalIdentifiersByUserId,
}
