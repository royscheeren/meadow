import { cleanExpiredSessions, createSession, deleteSession, deleteSessionsByUserId, getSessionById } from './session.js'
import { getSigninRequestById, insertSigninRequest, updateSigninRequest } from './signin.js'
import { getLoginAttemptByChallenge, insertLoginAttempt, updateLoginAttempt } from './loginAttempt.js'
import { deleteOidcClient, getOidcClientByHydraId, getOidcClientsByUserId, insertOidcClient } from './oidcClient.js'
import { getAllUsers, getUserByEthereumAddress, getUserById, insertUser, updateUserById } from './user.js'
import { DatabaseQueries } from './queries.types.js'

export const queries: DatabaseQueries = {
  getUserById,
  getUserByEthereumAddress,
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
  insertOidcClient,
  getOidcClientsByUserId,
  getOidcClientByHydraId,
  deleteOidcClient,
  insertLoginAttempt,
  getLoginAttemptByChallenge,
  updateLoginAttempt,
}
