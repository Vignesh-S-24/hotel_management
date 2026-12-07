import { apiGet, apiPatch, apiPost } from '../apiService'
import {
  AUTH_CHANGE_PASSWORD,
  AUTH_FORGOT_PASSWORD,
  AUTH_LOGIN,
  AUTH_LOGOUT,
  AUTH_PROFILE,
  AUTH_REFRESH_TOKEN,
  AUTH_RESET_PASSWORD,
  AUTH_SWITCH_ROLE,
  USERS_CREATE,
} from '../endpoints'

// Create user (Owner / Admin)
export const createUser = (data) => {
  return apiPost(USERS_CREATE, data)
}

// Login user
export const loginUser = (data) => {
  return apiPost(AUTH_LOGIN, data)
}

// Logout user
export const logoutUser = (data) => {
  return apiPost(AUTH_LOGOUT, data)
}

// Refresh access token (skipAuthRefresh prevents 401 refresh loops)
export const refreshAuthToken = (data) => {
  return apiPost(AUTH_REFRESH_TOKEN, data, { skipAuthRefresh: true })
}

// Fetch logged-in user profile
export const getProfile = () => {
  return apiGet(AUTH_PROFILE)
}

// Switch role (dev)
export const switchUserRole = (data) => {
  return apiPost(AUTH_SWITCH_ROLE, data)
}

// Change password
export const changePassword = (data) => {
  return apiPost(AUTH_CHANGE_PASSWORD, data)
}

// Forgot password
export const forgotPassword = (data) => {
  return apiPost(AUTH_FORGOT_PASSWORD, data)
}

// Reset password
export const resetPassword = (data) => {
  return apiPost(AUTH_RESET_PASSWORD, data)
}

// Update own profile
export const updateProfile = (data) => {
  return apiPatch(AUTH_PROFILE, data)
}
