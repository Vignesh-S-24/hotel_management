import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  adjustStockBalance,
  approveStockRequest,
  createStockItem,
  createStockRequest,
  getMyStock,
  getStockAlerts,
  getStockItemById,
  getStockItems,
  getStockRequestById,
  getStockRequests,
  getStockTransactions,
  issueStockRequest,
  recordStockReceipt,
  rejectStockRequest,
  updateStockItem,
} from '../../services/stock/stockService'

// Central Stock
export const useStockAlerts = (params, options = {}) =>
  useQuery({
    queryKey: ['stock', 'alerts', params],
    queryFn: () => getStockAlerts(params),
    ...options,
  })

/** GET /stock/transactions — filters: see QUERY_FILTERS.stockTransactions in hooks/queryFilters.js */
export const useStockTransactions = (params, options = {}) => {
  const query = cleanParams('stockTransactions', params)
  return useQuery({
    queryKey: ['stock', 'transactions', query],
    queryFn: () => getStockTransactions(query),
    ...options,
  })
}

/** GET /stock — filters: see QUERY_FILTERS.stock in hooks/queryFilters.js */
export const useStockItems = (params, options = {}) => {
  const query = cleanParams('stock', params)
  return useQuery({
    queryKey: ['stock', query],
    queryFn: () => getStockItems(query),
    ...options,
  })
}

export const useStockItem = (id, options = {}) =>
  useQuery({
    queryKey: ['stock', id],
    queryFn: () => getStockItemById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateStockItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createStockItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export const useUpdateStockItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateStockItem(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export const useRecordStockReceipt = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => recordStockReceipt(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export const useAdjustStockBalance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => adjustStockBalance(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

// Stock Requests
/** GET /stock/my-stock — filters: see QUERY_FILTERS.myStock in hooks/queryFilters.js */
export const useMyStock = (params, options = {}) => {
  const query = cleanParams('myStock', params)
  return useQuery({
    queryKey: ['stock', 'my-stock', query],
    queryFn: () => getMyStock(query),
    ...options,
  })
}

/** GET /stock/requests — filters: see QUERY_FILTERS.stockRequests in hooks/queryFilters.js */
export const useStockRequests = (params, options = {}) => {
  const query = cleanParams('stockRequests', params)
  return useQuery({
    queryKey: ['stock', 'requests', query],
    queryFn: () => getStockRequests(query),
    ...options,
  })
}

export const useStockRequest = (id, options = {}) =>
  useQuery({
    queryKey: ['stock', 'requests', id],
    queryFn: () => getStockRequestById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateStockRequest = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createStockRequest,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export const useApproveStockRequest = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => approveStockRequest(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export const useRejectStockRequest = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => rejectStockRequest(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export const useIssueStockRequest = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => issueStockRequest(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stock'] }),
  })
}
