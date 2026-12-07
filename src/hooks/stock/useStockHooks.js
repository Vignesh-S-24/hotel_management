import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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

export const useStockTransactions = (params, options = {}) =>
  useQuery({
    queryKey: ['stock', 'transactions', params],
    queryFn: () => getStockTransactions(params),
    ...options,
  })

export const useStockItems = (params, options = {}) =>
  useQuery({
    queryKey: ['stock', params],
    queryFn: () => getStockItems(params),
    ...options,
  })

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
export const useMyStock = (params, options = {}) =>
  useQuery({
    queryKey: ['stock', 'my-stock', params],
    queryFn: () => getMyStock(params),
    ...options,
  })

export const useStockRequests = (params, options = {}) =>
  useQuery({
    queryKey: ['stock', 'requests', params],
    queryFn: () => getStockRequests(params),
    ...options,
  })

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
