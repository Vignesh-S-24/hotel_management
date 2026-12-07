import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createFloorWalk,
  getFloorWalkById,
  getFloorWalks,
} from '../../services/floorWalk/floorWalkService'

export const useFloorWalks = (params, options = {}) =>
  useQuery({
    queryKey: ['floorWalk', params],
    queryFn: () => getFloorWalks(params),
    ...options,
  })

export const useFloorWalk = (id, options = {}) =>
  useQuery({
    queryKey: ['floorWalk', id],
    queryFn: () => getFloorWalkById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateFloorWalk = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createFloorWalk,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['floorWalk'] }),
  })
}
