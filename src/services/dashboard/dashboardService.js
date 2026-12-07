import { apiGetParams } from '../apiService'
import {
  DASHBOARD_BASE,
  DASHBOARD_FO,
  DASHBOARD_HK,
  DASHBOARD_OWNER,
  DASHBOARD_SUPERVISOR,
} from '../endpoints'

export const getDashboard = (params) => apiGetParams(DASHBOARD_BASE, params)
export const getOwnerDashboard = (params) => apiGetParams(DASHBOARD_OWNER, params)
export const getSupervisorDashboard = (params) => apiGetParams(DASHBOARD_SUPERVISOR, params)
export const getFoDashboard = (params) => apiGetParams(DASHBOARD_FO, params)
export const getHkDashboard = (params) => apiGetParams(DASHBOARD_HK, params)
