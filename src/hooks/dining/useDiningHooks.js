import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createDiningRecord,
  deleteDiningRecord,
  getDiningDailySummary,
  getDiningMonthlySummary,
  getDiningRecordById,
  getDiningRecords,
  updateDiningRecord,
} from '../../services/dining/diningService'

export const useDiningDailySummary = (params, options = {}) =>
  useQuery({
    queryKey: ['dining', 'summary', 'daily', params],
    queryFn: () => getDiningDailySummary(params),
    ...options,
  })

export const useDiningMonthlySummary = (params, options = {}) =>
  useQuery({
    queryKey: ['dining', 'summary', 'monthly', params],
    queryFn: () => getDiningMonthlySummary(params),
    ...options,
  })

export const useDiningRecords = (params, options = {}) =>
  useQuery({
    queryKey: ['dining', params],
    queryFn: () => getDiningRecords(params),
    ...options,
  })

export const useDiningRecord = (id, options = {}) =>
  useQuery({
    queryKey: ['dining', id],
    queryFn: () => getDiningRecordById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateDiningRecord = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createDiningRecord,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dining'] }),
  })
}

export const useUpdateDiningRecord = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateDiningRecord(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dining'] }),
  })
}

export const useDeleteDiningRecord = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteDiningRecord,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dining'] }),
  })
}
