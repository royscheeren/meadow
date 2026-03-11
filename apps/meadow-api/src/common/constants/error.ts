// Auth errors
export const SIGNIN_REQUEST_NOT_FOUND_ERROR = 'Signin request not found'
export const SIGNIN_REQUEST_EXPIRED_ERROR = 'Signin request has expired'
export const SIGNIN_REQUEST_ALREADY_COMPLETED_ERROR = 'Signin request has already been completed'
export const INVALID_SIGNATURE_ERROR = 'Invalid signature'
export const SESSION_NOT_FOUND_ERROR = 'Session not found'
export const SESSION_EXPIRED_ERROR = 'Session has expired'
export const UNAUTHORIZED_ERROR = 'Unauthorized'

// User errors
export const USER_NOT_FOUND_ERROR = 'User not found'
export const USER_NOT_APPROVED_ERROR = 'User is not approved'
export const INSERT_USER_ERROR = 'Failed to insert user'
export const UPDATE_USER_ERROR = 'Failed to update user'

// OIDC client errors
export const OIDC_CLIENT_NOT_FOUND_ERROR = 'OIDC client not found'
export const OIDC_CLIENT_FORBIDDEN_ERROR = 'You do not own this OIDC client'
export const INSERT_OIDC_CLIENT_ERROR = 'Failed to insert OIDC client'
export const DELETE_OIDC_CLIENT_ERROR = 'Failed to delete OIDC client'

// Hydra errors
export const HYDRA_LOGIN_CHALLENGE_MISSING_ERROR = 'Login challenge is required'
export const HYDRA_CONSENT_CHALLENGE_MISSING_ERROR = 'Consent challenge is required'
export const LOGIN_ATTEMPT_NOT_FOUND_ERROR = 'Login attempt not found'
export const INSERT_LOGIN_ATTEMPT_ERROR = 'Failed to insert login attempt'

// Service auth errors
export const SERVICE_API_KEY_MISSING_ERROR = 'Service API key is required'
export const SERVICE_API_KEY_INVALID_ERROR = 'Service API key is invalid'
export const SERVICE_API_KEY_EXPIRED_ERROR = 'Service API key has expired'
export const SERVICE_API_KEY_REVOKED_ERROR = 'Service API key is revoked'
export const SERVICE_FORBIDDEN_ERROR = 'Service is not allowed to perform this action'

// CSRF errors
export const INVALID_ORIGIN_ERROR = 'Origin is not allowed'

// Generic
export const NO_DATA_RETURNED = 'No data returned'
export const INTERNAL_SERVER_ERROR = 'Internal server error'
