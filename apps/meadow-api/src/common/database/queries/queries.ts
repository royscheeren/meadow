import { cleanExpiredSessions, createSession, deleteSession, deleteSessionsByTenantId, getSessionById } from './session.js'
import { getSigninRequestById, insertSigninRequest, updateSigninRequest } from './signin.js'
import { getLoginAttemptByChallenge, insertLoginAttempt, updateLoginAttempt } from './loginAttempt.js'
import { deleteApplication, getApplicationById, getApplicationsByTenantId, insertApplication, updateApplicationName } from './application.js'
import { getAllTenants, getTenantById, getTenantByScopedIdentifier, insertTenant, updateTenantById } from './tenant.js'
import { getGlobalIdentifiersByTenantId, insertGlobalIdentifier } from './globalIdentifier.js'
import { getAllEnvironmentUsers, getOrCreateEnvironmentUser, getEnvironmentUserById, updateEnvironmentUser } from './endUser.js'
import {
  insertEnvironment,
  getEnvironmentsByApplicationId,
  getEnvironmentById,
  getEnvironmentByHydraClientId,
  getEnvironmentByAppAndType,
  deleteEnvironment,
} from './environment.js'
import { DatabaseQueries } from './queries.types.js'

export const queries: DatabaseQueries = {
  getTenantById,
  getTenantByScopedIdentifier,
  insertTenant,
  updateTenantById,
  getAllTenants,
  createSession,
  getSessionById,
  deleteSession,
  deleteSessionsByTenantId,
  cleanExpiredSessions,
  insertSigninRequest,
  getSigninRequestById,
  updateSigninRequest,
  insertApplication,
  getApplicationsByTenantId,
  getApplicationById,
  updateApplicationName,
  deleteApplication,
  insertLoginAttempt,
  getLoginAttemptByChallenge,
  updateLoginAttempt,
  insertGlobalIdentifier,
  getGlobalIdentifiersByTenantId,
  insertEnvironment,
  getEnvironmentsByApplicationId,
  getEnvironmentById,
  getEnvironmentByHydraClientId,
  getEnvironmentByAppAndType,
  deleteEnvironment,
  getOrCreateEnvironmentUser,
  getAllEnvironmentUsers,
  getEnvironmentUserById,
  updateEnvironmentUser,
}
