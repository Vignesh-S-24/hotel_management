import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  createFloorWalk,
  getFloorWalkById,
  getFloorWalks,
} from '../../services/floorWalk/floorWalkService'

/** GET /floor-walk — filters: see QUERY_FILTERS.floorWalk in hooks/queryFilters.js */
export const useFloorWalks = (params, options = {}) => {
  const query = cleanParams('floorWalk', params)
  return useQuery({
    queryKey: ['floorWalk', query],
    queryFn: () => getFloorWalks(query),
    ...options,
  })
}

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
