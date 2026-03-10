import { DatabaseConnection } from '../database.js'
import {
  cleanExpiredSessions,
  createSession,
  deleteSession,
  deleteSessionsByTenantId,
  getSessionById,
} from './session.js'
import { getSigninRequestById, insertSigninRequest, updateSigninRequest } from './signin.js'
import { getLoginAttemptByChallenge, insertLoginAttempt, updateLoginAttempt } from './loginAttempt.js'
import {
  deleteApplication,
  getApplicationById,
  getApplicationsByTenantId,
  insertApplication,
  updateApplicationName,
} from './application.js'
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
import {
  getServiceApiKeyByPrefix,
  getServiceApiKeyById,
  getServiceApiKeys,
  insertServiceApiKey,
  updateServiceApiKeyById,
} from './serviceApiKey.js'
import {
  deleteTenantEntitlementById,
  getTenantEntitlementById,
  getTenantEntitlements,
  getTenantEntitlementsByService,
  insertTenantEntitlement,
  updateTenantEntitlementById,
} from './tenantEntitlement.js'

export type DatabaseQueries = {
  getTenantById: (db: DatabaseConnection) => ReturnType<typeof getTenantById>
  getTenantByScopedIdentifier: (db: DatabaseConnection) => ReturnType<typeof getTenantByScopedIdentifier>
  insertTenant: (db: DatabaseConnection) => ReturnType<typeof insertTenant>
  updateTenantById: (db: DatabaseConnection) => ReturnType<typeof updateTenantById>
  getAllTenants: (db: DatabaseConnection) => ReturnType<typeof getAllTenants>
  createSession: (db: DatabaseConnection) => ReturnType<typeof createSession>
  getSessionById: (db: DatabaseConnection) => ReturnType<typeof getSessionById>
  deleteSession: (db: DatabaseConnection) => ReturnType<typeof deleteSession>
  deleteSessionsByTenantId: (db: DatabaseConnection) => ReturnType<typeof deleteSessionsByTenantId>
  cleanExpiredSessions: (db: DatabaseConnection) => ReturnType<typeof cleanExpiredSessions>
  insertSigninRequest: (db: DatabaseConnection) => ReturnType<typeof insertSigninRequest>
  getSigninRequestById: (db: DatabaseConnection) => ReturnType<typeof getSigninRequestById>
  updateSigninRequest: (db: DatabaseConnection) => ReturnType<typeof updateSigninRequest>
  insertApplication: (db: DatabaseConnection) => ReturnType<typeof insertApplication>
  getApplicationsByTenantId: (db: DatabaseConnection) => ReturnType<typeof getApplicationsByTenantId>
  getApplicationById: (db: DatabaseConnection) => ReturnType<typeof getApplicationById>
  updateApplicationName: (db: DatabaseConnection) => ReturnType<typeof updateApplicationName>
  deleteApplication: (db: DatabaseConnection) => ReturnType<typeof deleteApplication>
  insertLoginAttempt: (db: DatabaseConnection) => ReturnType<typeof insertLoginAttempt>
  getLoginAttemptByChallenge: (db: DatabaseConnection) => ReturnType<typeof getLoginAttemptByChallenge>
  updateLoginAttempt: (db: DatabaseConnection) => ReturnType<typeof updateLoginAttempt>
  insertGlobalIdentifier: (db: DatabaseConnection) => ReturnType<typeof insertGlobalIdentifier>
  getGlobalIdentifiersByTenantId: (db: DatabaseConnection) => ReturnType<typeof getGlobalIdentifiersByTenantId>
  insertEnvironment: (db: DatabaseConnection) => ReturnType<typeof insertEnvironment>
  getEnvironmentsByApplicationId: (db: DatabaseConnection) => ReturnType<typeof getEnvironmentsByApplicationId>
  getEnvironmentById: (db: DatabaseConnection) => ReturnType<typeof getEnvironmentById>
  getEnvironmentByHydraClientId: (db: DatabaseConnection) => ReturnType<typeof getEnvironmentByHydraClientId>
  getEnvironmentByAppAndType: (db: DatabaseConnection) => ReturnType<typeof getEnvironmentByAppAndType>
  deleteEnvironment: (db: DatabaseConnection) => ReturnType<typeof deleteEnvironment>
  getOrCreateEnvironmentUser: (db: DatabaseConnection) => ReturnType<typeof getOrCreateEnvironmentUser>
  getAllEnvironmentUsers: (db: DatabaseConnection) => ReturnType<typeof getAllEnvironmentUsers>
  getEnvironmentUserById: (db: DatabaseConnection) => ReturnType<typeof getEnvironmentUserById>
  updateEnvironmentUser: (db: DatabaseConnection) => ReturnType<typeof updateEnvironmentUser>
  getServiceApiKeyByPrefix: (db: DatabaseConnection) => ReturnType<typeof getServiceApiKeyByPrefix>
  getServiceApiKeyById: (db: DatabaseConnection) => ReturnType<typeof getServiceApiKeyById>
  insertServiceApiKey: (db: DatabaseConnection) => ReturnType<typeof insertServiceApiKey>
  updateServiceApiKeyById: (db: DatabaseConnection) => ReturnType<typeof updateServiceApiKeyById>
  getServiceApiKeys: (db: DatabaseConnection) => ReturnType<typeof getServiceApiKeys>
  getTenantEntitlements: (db: DatabaseConnection) => ReturnType<typeof getTenantEntitlements>
  getTenantEntitlementById: (db: DatabaseConnection) => ReturnType<typeof getTenantEntitlementById>
  getTenantEntitlementsByService: (db: DatabaseConnection) => ReturnType<typeof getTenantEntitlementsByService>
  insertTenantEntitlement: (db: DatabaseConnection) => ReturnType<typeof insertTenantEntitlement>
  updateTenantEntitlementById: (db: DatabaseConnection) => ReturnType<typeof updateTenantEntitlementById>
  deleteTenantEntitlementById: (db: DatabaseConnection) => ReturnType<typeof deleteTenantEntitlementById>
}
