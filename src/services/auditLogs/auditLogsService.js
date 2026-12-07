import { apiGet, apiGetParams } from '../apiService'
import { AUDIT_LOGS_BASE, AUDIT_LOGS_BY_ID } from '../endpoints'

export const getAuditLogs = (params) => apiGetParams(AUDIT_LOGS_BASE, params)
export const getAuditLogById = (id) => apiGet(AUDIT_LOGS_BY_ID(id))
