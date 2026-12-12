import { useQuery } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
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

/** GET /reports/rooms — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useRoomsReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'rooms', query],
    queryFn: () => getRoomsReport(query),
    ...options,
  })
}

/** GET /reports/cleaning — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useCleaningReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'cleaning', query],
    queryFn: () => getCleaningReport(query),
    ...options,
  })
}

/** GET /reports/tasks — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useTasksReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'tasks', query],
    queryFn: () => getTasksReport(query),
    ...options,
  })
}

/** GET /reports/maintenance — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useMaintenanceReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'maintenance', query],
    queryFn: () => getMaintenanceReport(query),
    ...options,
  })
}

/** GET /reports/laundry — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useLaundryReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'laundry', query],
    queryFn: () => getLaundryReport(query),
    ...options,
  })
}

/** GET /reports/supplies — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useSuppliesReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'supplies', query],
    queryFn: () => getSuppliesReport(query),
    ...options,
  })
}

/** GET /reports/stock — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useStockReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'stock', query],
    queryFn: () => getStockReport(query),
    ...options,
  })
}

/** GET /reports/stock-issuance — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useStockIssuanceReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'stock-issuance', query],
    queryFn: () => getStockIssuanceReport(query),
    ...options,
  })
}

/** GET /reports/dining — filters: see QUERY_FILTERS.reports in hooks/queryFilters.js */
export const useDiningReport = (params, options = {}) => {
  const query = cleanParams('reports', params)
  return useQuery({
    queryKey: ['reports', 'dining', query],
    queryFn: () => getDiningReport(query),
    ...options,
  })
}
