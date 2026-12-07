import { apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  MAINTENANCE_ASSIGN,
  MAINTENANCE_BASE,
  MAINTENANCE_BY_ID,
  MAINTENANCE_COMMENTS,
  MAINTENANCE_COMPLETE,
  MAINTENANCE_START,
  MAINTENANCE_VERIFY,
} from '../endpoints'

export const createMaintenance = (data) => apiPost(MAINTENANCE_BASE, data)
export const getMaintenanceList = (params) => apiGetParams(MAINTENANCE_BASE, params)
export const getMaintenanceById = (id) => apiGet(MAINTENANCE_BY_ID(id))
export const updateMaintenance = (id, data) => apiPatch(MAINTENANCE_BY_ID(id), data)
export const assignMaintenance = (id, data) => apiPost(MAINTENANCE_ASSIGN(id), data)
export const startMaintenance = (id, data) => apiPost(MAINTENANCE_START(id), data)
export const completeMaintenance = (id, data) => apiPost(MAINTENANCE_COMPLETE(id), data)
export const verifyMaintenance = (id, data) => apiPost(MAINTENANCE_VERIFY(id), data)
export const addMaintenanceComment = (id, data) => apiPost(MAINTENANCE_COMMENTS(id), data)
