import { apiGetParams } from '../apiService'
import {
  REPORTS_CLEANING,
  REPORTS_DINING,
  REPORTS_LAUNDRY,
  REPORTS_MAINTENANCE,
  REPORTS_ROOMS,
  REPORTS_STOCK,
  REPORTS_STOCK_ISSUANCE,
  REPORTS_SUPPLIES,
  REPORTS_TASKS,
} from '../endpoints'

export const getRoomsReport = (params) => apiGetParams(REPORTS_ROOMS, params)
export const getCleaningReport = (params) => apiGetParams(REPORTS_CLEANING, params)
export const getTasksReport = (params) => apiGetParams(REPORTS_TASKS, params)
export const getMaintenanceReport = (params) => apiGetParams(REPORTS_MAINTENANCE, params)
export const getLaundryReport = (params) => apiGetParams(REPORTS_LAUNDRY, params)
export const getSuppliesReport = (params) => apiGetParams(REPORTS_SUPPLIES, params)
export const getStockReport = (params) => apiGetParams(REPORTS_STOCK, params)
export const getStockIssuanceReport = (params) => apiGetParams(REPORTS_STOCK_ISSUANCE, params)
export const getDiningReport = (params) => apiGetParams(REPORTS_DINING, params)
