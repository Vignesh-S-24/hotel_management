import { apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  STOCK_ADJUST,
  STOCK_ALERTS,
  STOCK_BASE,
  STOCK_BY_ID,
  STOCK_MY_STOCK,
  STOCK_RECEIPT,
  STOCK_REQUESTS_APPROVE,
  STOCK_REQUESTS_BASE,
  STOCK_REQUESTS_BY_ID,
  STOCK_REQUESTS_ISSUE,
  STOCK_REQUESTS_REJECT,
  STOCK_TRANSACTIONS,
} from '../endpoints'

// Central Stock
export const getStockAlerts = (params) => apiGetParams(STOCK_ALERTS, params)
export const getStockTransactions = (params) => apiGetParams(STOCK_TRANSACTIONS, params)
export const createStockItem = (data) => apiPost(STOCK_BASE, data)
export const getStockItems = (params) => apiGetParams(STOCK_BASE, params)
export const getStockItemById = (id) => apiGet(STOCK_BY_ID(id))
export const updateStockItem = (id, data) => apiPatch(STOCK_BY_ID(id), data)
export const recordStockReceipt = (id, data) => apiPost(STOCK_RECEIPT(id), data)
export const adjustStockBalance = (id, data) => apiPost(STOCK_ADJUST(id), data)

// Stock Requests
export const getMyStock = (params) => apiGetParams(STOCK_MY_STOCK, params)
export const createStockRequest = (data) => apiPost(STOCK_REQUESTS_BASE, data)
export const getStockRequests = (params) => apiGetParams(STOCK_REQUESTS_BASE, params)
export const getStockRequestById = (id) => apiGet(STOCK_REQUESTS_BY_ID(id))
export const approveStockRequest = (id, data) => apiPost(STOCK_REQUESTS_APPROVE(id), data)
export const rejectStockRequest = (id, data) => apiPost(STOCK_REQUESTS_REJECT(id), data)
export const issueStockRequest = (id, data) => apiPost(STOCK_REQUESTS_ISSUE(id), data)
