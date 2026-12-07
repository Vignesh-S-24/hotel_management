import { useQuery } from '@tanstack/react-query'
import {
  getDashboard,
  getFoDashboard,
  getHkDashboard,
  getOwnerDashboard,
  getSupervisorDashboard,
} from '../../services/dashboard/dashboardService'

export const useDashboard = (params, options = {}) =>
  useQuery({
    queryKey: ['dashboard', params],
    queryFn: () => getDashboard(params),
    ...options,
  })

export const useOwnerDashboard = (params, options = {}) =>
  useQuery({
    queryKey: ['dashboard', 'owner', params],
    queryFn: () => getOwnerDashboard(params),
    ...options,
  })

export const useSupervisorDashboard = (params, options = {}) =>
  useQuery({
    queryKey: ['dashboard', 'supervisor', params],
    queryFn: () => getSupervisorDashboard(params),
    ...options,
  })

export const useFoDashboard = (params, options = {}) =>
  useQuery({
    queryKey: ['dashboard', 'fo', params],
    queryFn: () => getFoDashboard(params),
    ...options,
  })

export const useHkDashboard = (params, options = {}) =>
  useQuery({
    queryKey: ['dashboard', 'hk', params],
    queryFn: () => getHkDashboard(params),
    ...options,
  })
