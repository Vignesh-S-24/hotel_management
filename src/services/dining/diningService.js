import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  DINING_BASE,
  DINING_BY_ID,
  DINING_SUMMARY_DAILY,
  DINING_SUMMARY_MONTHLY,
} from '../endpoints'

export const getDiningDailySummary = (params) => apiGetParams(DINING_SUMMARY_DAILY, params)
export const getDiningMonthlySummary = (params) => apiGetParams(DINING_SUMMARY_MONTHLY, params)
export const createDiningRecord = (data) => apiPost(DINING_BASE, data)
export const getDiningRecords = (params) => apiGetParams(DINING_BASE, params)
export const getDiningRecordById = (id) => apiGet(DINING_BY_ID(id))
export const updateDiningRecord = (id, data) => apiPatch(DINING_BY_ID(id), data)
export const deleteDiningRecord = (id) => apiDelete(DINING_BY_ID(id))
