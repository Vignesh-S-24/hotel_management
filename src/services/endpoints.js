// System Endpoints
export const HEALTH_CHECK = '/health'

// Auth Endpoints
export const AUTH_LOGIN = '/auth/login'
export const AUTH_LOGOUT = '/auth/logout'
export const AUTH_REFRESH_TOKEN = '/auth/refresh'
export const AUTH_FORGOT_PASSWORD = '/auth/forgot-password'
export const AUTH_RESET_PASSWORD = '/auth/reset-password'
export const AUTH_CHANGE_PASSWORD = '/auth/change-password'
export const AUTH_PROFILE = '/auth/me'
export const AUTH_SWITCH_ROLE = '/auth/dev/switch-role'

// Users Endpoints
export const USERS_CREATE = '/users'
export const USERS_LIST = '/users'
export const USERS_BY_ID = (id) => `/users/${id}`
export const USERS_ROLE = (id) => `/users/${id}/role`
export const USERS_AVAILABILITY = (id) => `/users/${id}/availability`

// Rooms Endpoints
export const ROOMS_BASE = '/rooms'
export const ROOMS_BY_ID = (id) => `/rooms/${id}`
export const ROOMS_HISTORY = (id) => `/rooms/${id}/history`
export const ROOMS_STATUS = (id) => `/rooms/${id}/status`
export const ROOMS_ASSIGN_HOUSEKEEPING = (id) => `/rooms/${id}/assign-housekeeping`
export const ROOM_TYPES_BASE = '/rooms/types'
export const ROOM_TYPES_BY_ID = (id) => `/rooms/types/${id}`

// Cleaning Endpoints
export const CLEANING_START = '/cleaning/start'
export const CLEANING_PAUSE = (id) => `/cleaning/${id}/pause`
export const CLEANING_RESUME = (id) => `/cleaning/${id}/resume`
export const CLEANING_CHECKLIST = (id) => `/cleaning/${id}/checklist`
export const CLEANING_COMPLETE = (id) => `/cleaning/${id}/complete`
export const CLEANING_HISTORY = '/cleaning/history'
export const CLEANING_BY_ID = (id) => `/cleaning/${id}`

// Room Verification Endpoints
export const ROOM_VERIFICATION_LIST = '/room-verification'
export const ROOM_VERIFICATION_VERIFY = (roomId) => `/room-verification/${roomId}/verify`

// Floor Walk Endpoints
export const FLOOR_WALK_BASE = '/floor-walk'
export const FLOOR_WALK_BY_ID = (id) => `/floor-walk/${id}`

// Tasks Endpoints
export const TASKS_BASE = '/tasks'
export const TASKS_BY_ID = (id) => `/tasks/${id}`
export const TASKS_ASSIGN = (id) => `/tasks/${id}/assign`
export const TASKS_START = (id) => `/tasks/${id}/start`
export const TASKS_PROGRESS = (id) => `/tasks/${id}/progress`
export const TASKS_COMPLETE = (id) => `/tasks/${id}/complete`
export const TASKS_SUBMIT_VERIFICATION = (id) => `/tasks/${id}/submit-verification`
export const TASKS_VERIFY = (id) => `/tasks/${id}/verify`
export const TASKS_COMMENTS = (id) => `/tasks/${id}/comments`

// Maintenance Endpoints
export const MAINTENANCE_BASE = '/maintenance'
export const MAINTENANCE_BY_ID = (id) => `/maintenance/${id}`
export const MAINTENANCE_ASSIGN = (id) => `/maintenance/${id}/assign`
export const MAINTENANCE_START = (id) => `/maintenance/${id}/start`
export const MAINTENANCE_COMPLETE = (id) => `/maintenance/${id}/complete`
export const MAINTENANCE_VERIFY = (id) => `/maintenance/${id}/verify`
export const MAINTENANCE_COMMENTS = (id) => `/maintenance/${id}/comments`

// Dining Endpoints
export const DINING_BASE = '/dining'
export const DINING_BY_ID = (id) => `/dining/${id}`
export const DINING_SUMMARY_DAILY = '/dining/summary/daily'
export const DINING_SUMMARY_MONTHLY = '/dining/summary/monthly'

// Laundry Endpoints
export const LAUNDRY_BASE = '/laundry'
export const LAUNDRY_BY_ID = (id) => `/laundry/${id}`
export const LAUNDRY_SEND = (id) => `/laundry/${id}/send`
export const LAUNDRY_RETURN = (id) => `/laundry/${id}/return`
export const LAUNDRY_MARK_FRESH = (id) => `/laundry/${id}/mark-fresh`

// Supplies Endpoints
export const SUPPLIES_BASE = '/supplies'
export const SUPPLIES_BY_ID = (id) => `/supplies/${id}`
export const SUPPLIES_USAGE = '/supplies/usage'
export const SUPPLIES_USAGE_REPORT = '/supplies/usage/report'

// Central Stock Endpoints
export const STOCK_BASE = '/stock'
export const STOCK_BY_ID = (id) => `/stock/${id}`
export const STOCK_ALERTS = '/stock/alerts'
export const STOCK_TRANSACTIONS = '/stock/transactions'
export const STOCK_RECEIPT = (id) => `/stock/${id}/receipt`
export const STOCK_ADJUST = (id) => `/stock/${id}/adjust`

// Stock Requests Endpoints
export const STOCK_MY_STOCK = '/stock/my-stock'
export const STOCK_REQUESTS_BASE = '/stock/requests'
export const STOCK_REQUESTS_BY_ID = (id) => `/stock/requests/${id}`
export const STOCK_REQUESTS_APPROVE = (id) => `/stock/requests/${id}/approve`
export const STOCK_REQUESTS_REJECT = (id) => `/stock/requests/${id}/reject`
export const STOCK_REQUESTS_ISSUE = (id) => `/stock/requests/${id}/issue`

// Dashboard Endpoints
export const DASHBOARD_BASE = '/dashboard'
export const DASHBOARD_OWNER = '/dashboard/owner'
export const DASHBOARD_SUPERVISOR = '/dashboard/supervisor'
export const DASHBOARD_FO = '/dashboard/fo'
export const DASHBOARD_HK = '/dashboard/hk'

// Reports Endpoints
export const REPORTS_ROOMS = '/reports/rooms'
export const REPORTS_CLEANING = '/reports/cleaning'
export const REPORTS_TASKS = '/reports/tasks'
export const REPORTS_MAINTENANCE = '/reports/maintenance'
export const REPORTS_LAUNDRY = '/reports/laundry'
export const REPORTS_SUPPLIES = '/reports/supplies'
export const REPORTS_STOCK = '/reports/stock'
export const REPORTS_STOCK_ISSUANCE = '/reports/stock-issuance'
export const REPORTS_DINING = '/reports/dining'

// Audit Logs Endpoints
export const AUDIT_LOGS_BASE = '/audit-logs'
export const AUDIT_LOGS_BY_ID = (id) => `/audit-logs/${id}`

// Shift Handovers Endpoints
export const SHIFT_HANDOVERS_BASE = '/shift-handovers'
export const SHIFT_HANDOVERS_HISTORY = '/shift-handovers/history'
export const SHIFT_HANDOVERS_LATEST = '/shift-handovers/latest'
export const SHIFT_HANDOVERS_BY_ID = (id) => `/shift-handovers/${id}`
export const SHIFT_HANDOVERS_ACKNOWLEDGE = (id) => `/shift-handovers/${id}/acknowledge`
