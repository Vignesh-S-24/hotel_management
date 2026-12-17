import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  acknowledgeShiftHandover,
  createShiftHandover,
  getLatestShiftHandover,
  getShiftHandoverById,
  getShiftHandoverHistory,
  getShiftHandovers,
} from '../../services/shiftHandovers/shiftHandoversService'

export const useShiftHandovers = (params, options = {}) =>
  useQuery({
    queryKey: ['shift-handovers', params],
    queryFn: () => getShiftHandovers(params),
    ...options,
  })

export const useShiftHandoverHistory = (params, options = {}) =>
  useQuery({
    queryKey: ['shift-handovers', 'history', params],
    queryFn: () => getShiftHandoverHistory(params),
    ...options,
  })

export const useLatestShiftHandover = (params, options = {}) =>
  useQuery({
    queryKey: ['shift-handovers', 'latest', params],
    queryFn: () => getLatestShiftHandover(params),
    ...options,
  })

export const useShiftHandover = (id, options = {}) =>
  useQuery({
    queryKey: ['shift-handovers', id],
    queryFn: () => getShiftHandoverById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateShiftHandover = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createShiftHandover,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shift-handovers'] }),
  })
}

export const useAcknowledgeShiftHandover = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => acknowledgeShiftHandover(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shift-handovers'] }),
  })
}
