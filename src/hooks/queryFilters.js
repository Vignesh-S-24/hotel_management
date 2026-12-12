
const PAGING = ['page', 'limit']
const SORTING = ['sortBy', 'sortOrder']
const DATE_RANGE = ['fromDate', 'toDate']

export const QUERY_FILTERS = {
  // GET /users
  users: [...PAGING, ...SORTING, 'search', 'role', 'isActive', 'availabilityStatus'],

  // GET /rooms
  rooms: [
    ...PAGING,
    ...SORTING,
    'search',
    'floor',
    'floorType',
    'roomNumber',
    'room',
    'roomId',
    'roomType',
    'status',
    'assignedHousekeeper',
  ],

  // GET /cleaning/history
  cleaningHistory: [...PAGING, 'roomId', 'housekeeperId', 'cleaningType', 'status', ...DATE_RANGE],

  // GET /room-verification
  roomVerification: [...PAGING, 'roomId', 'inspectorId', 'result'],

  // GET /floor-walk
  floorWalk: [...PAGING, 'floor', 'inspectionType', 'overallStatus', 'roomId', ...DATE_RANGE],

  // GET /tasks
  tasks: [...PAGING, ...SORTING, 'search', 'status', 'priority', 'assignedTo', 'roomId'],

  // GET /maintenance
  maintenance: [...PAGING, ...SORTING, 'search', 'status', 'priority', 'category', 'roomId'],

  // GET /dining
  dining: [...PAGING, 'mealType', 'date', ...DATE_RANGE],

  // GET /dining/summary/daily
  diningDaily: ['date'],

  // GET /dining/summary/monthly
  diningMonthly: ['year', 'month'],

  // GET /laundry
  laundry: [...PAGING, 'status', 'itemType', 'assignedTo', 'roomId'],

  // GET /supplies
  supplies: [...PAGING, 'search', 'category', 'lowStock'],

  // GET /supplies/usage
  suppliesUsage: [...PAGING, 'supplyItemId', 'usedBy', 'roomId', 'date', ...DATE_RANGE],

  // GET /supplies/usage/report
  suppliesUsageReport: [...DATE_RANGE],

  // GET /stock
  stock: [...PAGING, 'search', 'category', 'lowStock'],

  // GET /stock/transactions
  stockTransactions: [...PAGING, 'stockItemId', 'transactionType', ...DATE_RANGE],

  // GET /stock/my-stock
  myStock: ['employeeId'],

  // GET /stock/requests
  stockRequests: [...PAGING, 'status', 'requestedBy'],

  // GET /reports/{rooms|cleaning|tasks|maintenance|laundry|supplies|stock|stock-issuance|dining}
  reports: [...PAGING, ...DATE_RANGE, 'status', 'employeeId', 'format'],

  // GET /audit-logs
  auditLogs: [...PAGING, 'module', 'action', 'actorId', ...DATE_RANGE],
}

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '')

export function cleanParams(endpoint, params) {
  const allowed = QUERY_FILTERS[endpoint]
  if (!params || typeof params !== 'object') return {}
  if (!allowed) return params

  const out = {}
  const dropped = []
  Object.entries(params).forEach(([key, value]) => {
    if (!allowed.includes(key)) {
      if (!isEmpty(value)) dropped.push(key)
      return
    }
    if (!isEmpty(value)) out[key] = typeof value === 'string' ? value.trim() : value
  })

  if (dropped.length && import.meta.env?.DEV) {
    console.warn(`[${endpoint}] unsupported filter(s) ignored: ${dropped.join(', ')}`)
  }
  return out
}
