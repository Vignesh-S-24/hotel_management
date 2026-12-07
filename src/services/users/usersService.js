import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  USERS_AVAILABILITY,
  USERS_BY_ID,
  USERS_CREATE,
  USERS_LIST,
  USERS_ROLE,
} from '../endpoints'

export const createUser = (data) => apiPost(USERS_CREATE, data)
export const getUsers = (params) => apiGetParams(USERS_LIST, params)
export const getUserById = (id) => apiGet(USERS_BY_ID(id))
export const updateUser = (id, data) => apiPatch(USERS_BY_ID(id), data)
export const deleteUser = (id) => apiDelete(USERS_BY_ID(id))
export const assignUserRole = (id, data) => apiPatch(USERS_ROLE(id), data)
export const updateUserAvailability = (id, data) => apiPatch(USERS_AVAILABILITY(id), data)
