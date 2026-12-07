import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  assignRoomHousekeeping,
  createRoom,
  deleteRoom,
  getRoomById,
  getRoomHistory,
  getRooms,
  updateRoom,
  updateRoomStatus,
} from '../../services/rooms/roomsService'

export const useRooms = (params, options = {}) =>
  useQuery({
    queryKey: ['rooms', params],
    queryFn: () => getRooms(params),
    ...options,
  })

export const useRoom = (id, options = {}) =>
  useQuery({
    queryKey: ['rooms', id],
    queryFn: () => getRoomById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useRoomHistory = (id, params, options = {}) =>
  useQuery({
    queryKey: ['rooms', id, 'history', params],
    queryFn: () => getRoomHistory(id, params),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateRoom = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRoom,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}

export const useUpdateRoom = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateRoom(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}

export const useDeleteRoom = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteRoom,
    onSuccess: (_res, id) => {
      queryClient.removeQueries({ queryKey: ['rooms', id] })
      queryClient.invalidateQueries({
        queryKey: ['rooms'],
        predicate: (query) => query.queryKey[0] === 'rooms' && typeof query.queryKey[1] !== 'string',
      })
    },
  })
}

export const useUpdateRoomStatus = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateRoomStatus(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}

export const useAssignRoomHousekeeping = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => assignRoomHousekeeping(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}
