import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  createSupplyItem,
  deleteSupplyItem,
  getSupplyItemById,
  getSupplyItems,
  getSupplyUsageLogs,
  getSupplyUsageReport,
  logSupplyUsage,
  updateSupplyItem,
} from '../../services/supplies/suppliesService'

/** GET /supplies — filters: see QUERY_FILTERS.supplies in hooks/queryFilters.js */
export const useSupplyItems = (params, options = {}) => {
  const query = cleanParams('supplies', params)
  return useQuery({
    queryKey: ['supplies', query],
    queryFn: () => getSupplyItems(query),
    ...options,
  })
}

export const useSupplyItem = (id, options = {}) =>
  useQuery({
    queryKey: ['supplies', id],
    queryFn: () => getSupplyItemById(id),
    enabled: Boolean(id),
    ...options,
  })

/** GET /supplies/usage — filters: see QUERY_FILTERS.suppliesUsage in hooks/queryFilters.js */
export const useSupplyUsageLogs = (params, options = {}) => {
  const query = cleanParams('suppliesUsage', params)
  return useQuery({
    queryKey: ['supplies', 'usage', query],
    queryFn: () => getSupplyUsageLogs(query),
    ...options,
  })
}

/** GET /supplies/usage/report — filters: see QUERY_FILTERS.suppliesUsageReport in hooks/queryFilters.js */
export const useSupplyUsageReport = (params, options = {}) => {
  const query = cleanParams('suppliesUsageReport', params)
  return useQuery({
    queryKey: ['supplies', 'usage', 'report', query],
    queryFn: () => getSupplyUsageReport(query),
    ...options,
  })
}

export const useCreateSupplyItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSupplyItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplies'] }),
  })
}

export const useUpdateSupplyItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateSupplyItem(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplies'] }),
  })
}

export const useDeleteSupplyItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteSupplyItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplies'] }),
  })
}

export const useLogSupplyUsage = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logSupplyUsage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplies'] }),
  })
}
