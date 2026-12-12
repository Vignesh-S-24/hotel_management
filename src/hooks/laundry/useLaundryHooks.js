import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  createLaundryBatch,
  deleteLaundryBatch,
  getLaundryBatchById,
  getLaundryBatches,
  markLaundryFresh,
  returnLaundryBatch,
  sendLaundryBatch,
  updateLaundryBatch,
} from '../../services/laundry/laundryService'

/** GET /laundry — filters: see QUERY_FILTERS.laundry in hooks/queryFilters.js */
export const useLaundryBatches = (params, options = {}) => {
  const query = cleanParams('laundry', params)
  return useQuery({
    queryKey: ['laundry', query],
    queryFn: () => getLaundryBatches(query),
    ...options,
  })
}

export const useLaundryBatch = (id, options = {}) =>
  useQuery({
    queryKey: ['laundry', id],
    queryFn: () => getLaundryBatchById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateLaundryBatch = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createLaundryBatch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laundry'] }),
  })
}

export const useUpdateLaundryBatch = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateLaundryBatch(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laundry'] }),
  })
}

export const useDeleteLaundryBatch = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteLaundryBatch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laundry'] }),
  })
}

export const useSendLaundryBatch = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => sendLaundryBatch(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laundry'] }),
  })
}

export const useReturnLaundryBatch = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => returnLaundryBatch(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laundry'] }),
  })
}

export const useMarkLaundryFresh = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => markLaundryFresh(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laundry'] }),
  })
}
