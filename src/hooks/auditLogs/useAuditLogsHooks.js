import { useQuery } from '@tanstack/react-query'
import { cleanParams } from '../queryFilters'
import { getAuditLogById, getAuditLogs } from '../../services/auditLogs/auditLogsService'

/** GET /audit-logs — filters: see QUERY_FILTERS.auditLogs in hooks/queryFilters.js */
export const useAuditLogs = (params, options = {}) => {
  const query = cleanParams('auditLogs', params)
  return useQuery({
    queryKey: ['auditLogs', query],
    queryFn: () => getAuditLogs(query),
    ...options,
  })
}

export const useAuditLog = (id, options = {}) =>
  useQuery({
    queryKey: ['auditLogs', id],
    queryFn: () => getAuditLogById(id),
    enabled: Boolean(id),
    ...options,
  })
