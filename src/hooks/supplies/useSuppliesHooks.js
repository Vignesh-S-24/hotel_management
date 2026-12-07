import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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

export const useSupplyItems = (params, options = {}) =>
  useQuery({
    queryKey: ['supplies', params],
    queryFn: () => getSupplyItems(params),
    ...options,
  })

export const useSupplyItem = (id, options = {}) =>
  useQuery({
    queryKey: ['supplies', id],
    queryFn: () => getSupplyItemById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useSupplyUsageLogs = (params, options = {}) =>
  useQuery({
    queryKey: ['supplies', 'usage', params],
    queryFn: () => getSupplyUsageLogs(params),
    ...options,
  })

export const useSupplyUsageReport = (params, options = {}) =>
  useQuery({
    queryKey: ['supplies', 'usage', 'report', params],
    queryFn: () => getSupplyUsageReport(params),
    ...options,
  })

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
