import { useQuery } from '@tanstack/react-query'
import {
  getCleaningReport,
  getDiningReport,
  getLaundryReport,
  getMaintenanceReport,
  getRoomsReport,
  getStockIssuanceReport,
  getStockReport,
  getSuppliesReport,
  getTasksReport,
} from '../../services/reports/reportsService'

export const useRoomsReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'rooms', params],
    queryFn: () => getRoomsReport(params),
    ...options,
  })

export const useCleaningReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'cleaning', params],
    queryFn: () => getCleaningReport(params),
    ...options,
  })

export const useTasksReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'tasks', params],
    queryFn: () => getTasksReport(params),
    ...options,
  })

export const useMaintenanceReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'maintenance', params],
    queryFn: () => getMaintenanceReport(params),
    ...options,
  })

export const useLaundryReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'laundry', params],
    queryFn: () => getLaundryReport(params),
    ...options,
  })

export const useSuppliesReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'supplies', params],
    queryFn: () => getSuppliesReport(params),
    ...options,
  })

export const useStockReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'stock', params],
    queryFn: () => getStockReport(params),
    ...options,
  })

export const useStockIssuanceReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'stock-issuance', params],
    queryFn: () => getStockIssuanceReport(params),
    ...options,
  })

export const useDiningReport = (params, options = {}) =>
  useQuery({
    queryKey: ['reports', 'dining', params],
    queryFn: () => getDiningReport(params),
    ...options,
  })
