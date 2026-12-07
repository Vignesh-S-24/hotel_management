import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  SUPPLIES_BASE,
  SUPPLIES_BY_ID,
  SUPPLIES_USAGE,
  SUPPLIES_USAGE_REPORT,
} from '../endpoints'

export const logSupplyUsage = (data) => apiPost(SUPPLIES_USAGE, data)
export const getSupplyUsageLogs = (params) => apiGetParams(SUPPLIES_USAGE, params)
export const getSupplyUsageReport = (params) => apiGetParams(SUPPLIES_USAGE_REPORT, params)
export const createSupplyItem = (data) => apiPost(SUPPLIES_BASE, data)
export const getSupplyItems = (params) => apiGetParams(SUPPLIES_BASE, params)
export const getSupplyItemById = (id) => apiGet(SUPPLIES_BY_ID(id))
export const updateSupplyItem = (id, data) => apiPatch(SUPPLIES_BY_ID(id), data)
export const deleteSupplyItem = (id) => apiDelete(SUPPLIES_BY_ID(id))
