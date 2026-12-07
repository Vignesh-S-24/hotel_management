import { useQuery } from '@tanstack/react-query'
import { getAuditLogById, getAuditLogs } from '../../services/auditLogs/auditLogsService'

export const useAuditLogs = (params, options = {}) =>
  useQuery({
    queryKey: ['auditLogs', params],
    queryFn: () => getAuditLogs(params),
    ...options,
  })

export const useAuditLog = (id, options = {}) =>
  useQuery({
    queryKey: ['auditLogs', id],
    queryFn: () => getAuditLogById(id),
    enabled: Boolean(id),
    ...options,
  })
