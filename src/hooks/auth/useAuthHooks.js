import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  changePassword,
  createUser,
  forgotPassword,
  getProfile,
  loginUser,
  logoutUser,
  resetPassword,
  switchUserRole,
  updateProfile,
} from '../../services/auth/authService'

// Create user
export const useCreateUser = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

// Fetch logged-in user profile
export const useProfile = (options = {}) => {
  return useQuery({
    queryKey: ['authProfile'],
    queryFn: getProfile,
    enabled: Boolean(sessionStorage.getItem('accessToken')),
    ...options,
  })
}

// Login user
export const useLogin = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: loginUser,
    onSuccess: (res) => {
      const accessToken = res?.data?.accessToken || res?.accessToken
      const refreshToken = res?.data?.refreshToken || res?.refreshToken
      if (accessToken) sessionStorage.setItem('accessToken', accessToken)
      if (refreshToken) sessionStorage.setItem('refreshToken', refreshToken)
      queryClient.invalidateQueries({ queryKey: ['authProfile'] })
    },
  })
}

// Logout user
export const useLogout = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: logoutUser,
    onSettled: () => {
      sessionStorage.removeItem('accessToken')
      sessionStorage.removeItem('refreshToken')
      queryClient.removeQueries({ queryKey: ['authProfile'] })
    },
  })
}

// Switch role (dev)
export const useSwitchRole = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: switchUserRole,
    onSuccess: (res) => {
      const accessToken = res?.data?.accessToken || res?.accessToken
      if (accessToken) sessionStorage.setItem('accessToken', accessToken)
      queryClient.invalidateQueries({ queryKey: ['authProfile'] })
    },
  })
}

// Change password
export const useChangePassword = () => {
  return useMutation({
    mutationFn: changePassword,
  })
}

// Forgot password
export const useForgotPassword = () => {
  return useMutation({
    mutationFn: forgotPassword,
  })
}

// Reset password
export const useResetPassword = () => {
  return useMutation({
    mutationFn: resetPassword,
  })
}

// Update own profile
export const useUpdateProfile = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['authProfile'] })
    },
  })
}
