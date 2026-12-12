import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  createDiningRecord,
  deleteDiningRecord,
  getDiningDailySummary,
  getDiningMonthlySummary,
  getDiningRecordById,
  getDiningRecords,
  updateDiningRecord,
} from '../../services/dining/diningService'

/** GET /dining/summary/daily — filters: see QUERY_FILTERS.diningDaily in hooks/queryFilters.js */
export const useDiningDailySummary = (params, options = {}) => {
  const query = cleanParams('diningDaily', params)
  return useQuery({
    queryKey: ['dining', 'summary', 'daily', query],
    queryFn: () => getDiningDailySummary(query),
    ...options,
  })
}

/** GET /dining/summary/monthly — filters: see QUERY_FILTERS.diningMonthly in hooks/queryFilters.js */
export const useDiningMonthlySummary = (params, options = {}) => {
  const query = cleanParams('diningMonthly', params)
  return useQuery({
    queryKey: ['dining', 'summary', 'monthly', query],
    queryFn: () => getDiningMonthlySummary(query),
    ...options,
  })
}

/** GET /dining — filters: see QUERY_FILTERS.dining in hooks/queryFilters.js */
export const useDiningRecords = (params, options = {}) => {
  const query = cleanParams('dining', params)
  return useQuery({
    queryKey: ['dining', query],
    queryFn: () => getDiningRecords(query),
    ...options,
  })
}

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
