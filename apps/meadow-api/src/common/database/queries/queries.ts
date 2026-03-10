import { cleanExpiredSessions, createSession, deleteSession, deleteSessionsByTenantId, getSessionById } from './session'
import { getSigninRequestById, insertSigninRequest, updateSigninRequest } from './signin'
import { getLoginAttemptByChallenge, insertLoginAttempt, updateLoginAttempt } from './loginAttempt'
import { deleteApplication, getApplicationById, getApplicationsByTenantId, insertApplication, updateApplicationName } from './application'
import { getAllTenants, getTenantById, getTenantByScopedIdentifier, insertTenant, updateTenantById } from './tenant'
import { getGlobalIdentifiersByTenantId, insertGlobalIdentifier } from './globalIdentifier'
import { getAllEnvironmentUsers, getOrCreateEnvironmentUser, getEnvironmentUserById, updateEnvironmentUser } from './endUser'
import {
  insertEnvironment,
  getEnvironmentsByApplicationId,
  getEnvironmentById,
  getEnvironmentByHydraClientId,
  getEnvironmentByAppAndType,
  deleteEnvironment,
} from './environment'
import { getServiceApiKeyById, getServiceApiKeyByPrefix, getServiceApiKeys, insertServiceApiKey, updateServiceApiKeyById } from './serviceApiKey'
import {
  deleteTenantEntitlementById,
  getTenantEntitlementById,
  getTenantEntitlements,
  getTenantEntitlementsByService,
  insertTenantEntitlement,
  updateTenantEntitlementById,
} from './tenantEntitlement'
import { DatabaseQueries } from './queries.types'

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
  getServiceApiKeyByPrefix,
  getServiceApiKeyById,
  insertServiceApiKey,
  updateServiceApiKeyById,
  getServiceApiKeys,
  getTenantEntitlements,
  getTenantEntitlementById,
  getTenantEntitlementsByService,
  insertTenantEntitlement,
  updateTenantEntitlementById,
  deleteTenantEntitlementById,
}
