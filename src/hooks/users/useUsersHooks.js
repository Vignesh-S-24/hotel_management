import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  assignUserRole,
  createUser,
  deleteUser,
  getUserById,
  getUsers,
  updateUser,
  updateUserAvailability,
} from '../../services/users/usersService'

export const useUsers = (params, options = {}) =>
  useQuery({
    queryKey: ['users', params],
    queryFn: () => getUsers(params),
    ...options,
  })

export const useUser = (id, options = {}) =>
  useQuery({
    queryKey: ['users', id],
    queryFn: () => getUserById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateUser = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

export const useUpdateUser = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateUser(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

export const useDeleteUser = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

export const useAssignUserRole = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => assignUserRole(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

export const useUpdateUserAvailability = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateUserAvailability(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}
