import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getRoomVerifications,
  verifyRoom,
} from '../../services/roomVerification/roomVerificationService'

export const useRoomVerifications = (params, options = {}) =>
  useQuery({
    queryKey: ['roomVerification', params],
    queryFn: () => getRoomVerifications(params),
    ...options,
  })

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
