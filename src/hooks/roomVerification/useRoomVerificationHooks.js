import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import {
  getRoomVerifications,
  verifyRoom,
} from '../../services/roomVerification/roomVerificationService'

/** GET /room-verification — filters: see QUERY_FILTERS.roomVerification in hooks/queryFilters.js */
export const useRoomVerifications = (params, options = {}) => {
  const query = cleanParams('roomVerification', params)
  return useQuery({
    queryKey: ['roomVerification', query],
    queryFn: () => getRoomVerifications(query),
    ...options,
  })
}

export const useVerifyRoom = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ roomId, data }) => verifyRoom(roomId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roomVerification'] })
      // Verifying moves the room to ready / re-cleaning, so room lists must refresh too.
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
    },
  })
}
