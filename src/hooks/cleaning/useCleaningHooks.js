import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  completeCleaning,
  getCleaningById,
  getCleaningHistory,
  pauseCleaning,
  resumeCleaning,
  startCleaning,
  updateCleaningChecklist,
} from '../../services/cleaning/cleaningService'

/** GET /cleaning/history — filters: see QUERY_FILTERS.cleaningHistory in hooks/queryFilters.js */
export const useCleaningHistory = (params, options = {}) => {
  const query = cleanParams('cleaningHistory', params)
  return useQuery({
    queryKey: ['cleaning', 'history', query],
    queryFn: () => getCleaningHistory(query),
    ...options,
  })
}

export const useCleaningSession = (id, options = {}) =>
  useQuery({
    queryKey: ['cleaning', id],
    queryFn: () => getCleaningById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useStartCleaning = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: startCleaning,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cleaning'] }),
  })
}

export const usePauseCleaning = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => pauseCleaning(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cleaning'] }),
  })
}

export const useResumeCleaning = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => resumeCleaning(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cleaning'] }),
  })
}

export const useUpdateCleaningChecklist = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateCleaningChecklist(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cleaning'] }),
  })
}

export const useCompleteCleaning = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => completeCleaning(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cleaning'] }),
  })
}
