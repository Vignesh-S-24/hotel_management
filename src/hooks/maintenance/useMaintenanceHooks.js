import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  addMaintenanceComment,
  assignMaintenance,
  completeMaintenance,
  createMaintenance,
  getMaintenanceById,
  getMaintenanceList,
  startMaintenance,
  updateMaintenance,
  verifyMaintenance,
} from '../../services/maintenance/maintenanceService'

/** GET /maintenance — filters: see QUERY_FILTERS.maintenance in hooks/queryFilters.js */
export const useMaintenanceList = (params, options = {}) => {
  const query = cleanParams('maintenance', params)
  return useQuery({
    queryKey: ['maintenance', query],
    queryFn: () => getMaintenanceList(query),
    ...options,
  })
}

export const useMaintenance = (id, options = {}) =>
  useQuery({
    queryKey: ['maintenance', id],
    queryFn: () => getMaintenanceById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateMaintenance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createMaintenance,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useUpdateMaintenance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateMaintenance(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useAssignMaintenance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => assignMaintenance(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useStartMaintenance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => startMaintenance(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useCompleteMaintenance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => completeMaintenance(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useVerifyMaintenance = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => verifyMaintenance(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useAddMaintenanceComment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => addMaintenanceComment(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}
