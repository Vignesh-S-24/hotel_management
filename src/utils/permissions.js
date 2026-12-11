export const MODULES = {
  USERS: 'users',
  ROOMS: 'rooms',
  CLEANING: 'cleaning',
  ROOM_VERIFICATION: 'roomVerification',
  FLOOR_WALK: 'floorWalk',
  TASKS: 'tasks',
  MAINTENANCE: 'maintenance',
  DINING: 'dining',
  LAUNDRY: 'laundry',
  SUPPLIES: 'supplies',
  STOCK: 'stock',
  STOCK_REQUESTS: 'stockRequests',
  DASHBOARD: 'dashboard',
  REPORTS: 'reports',
  AUDIT_LOGS: 'auditLogs',
}

export const ACTIONS = {
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  VERIFY: 'verify',
  ADJUST: 'adjust',
  APPROVE: 'approve',
  REJECT: 'reject',
  ISSUE: 'issue',
}

export const MODULE_ACTIONS = {
  [MODULES.USERS]: ['create', 'read', 'update', 'delete'],
  [MODULES.ROOMS]: ['create', 'read', 'update', 'delete'],
  [MODULES.CLEANING]: ['create', 'read', 'update', 'delete'],
  [MODULES.ROOM_VERIFICATION]: ['read', 'verify'],
  [MODULES.FLOOR_WALK]: ['create', 'read'],
  [MODULES.TASKS]: ['create', 'read', 'update', 'delete', 'verify'],
  [MODULES.MAINTENANCE]: ['create', 'read', 'update', 'verify'],
  [MODULES.DINING]: ['create', 'read', 'update', 'delete'],
  [MODULES.LAUNDRY]: ['create', 'read', 'update', 'delete'],
  [MODULES.SUPPLIES]: ['create', 'read', 'update', 'delete'],
  [MODULES.STOCK]: ['create', 'read', 'update', 'adjust'],
  [MODULES.STOCK_REQUESTS]: ['create', 'read', 'approve', 'reject', 'issue'],
  [MODULES.DASHBOARD]: ['read'],
  [MODULES.REPORTS]: ['read'],
  [MODULES.AUDIT_LOGS]: ['read'],
}

const getPermissions = (userOrPermissions) => {
  if (!userOrPermissions) return {}
  return userOrPermissions.permissions ?? userOrPermissions
}

export const can = (userOrPermissions, module, action) => {
  let mod = module
  let act = action
  if (act === undefined && typeof mod === 'string' && mod.includes('.')) {
    ;[mod, act] = mod.split('.')
  }
  const perms = getPermissions(userOrPermissions)
  return perms?.[mod]?.[act] === true
}

export const cannot = (userOrPermissions, module, action) =>
  !can(userOrPermissions, module, action)

export const canAny = (userOrPermissions, checks = []) =>
  checks.some((check) => can(userOrPermissions, check))

export const canAll = (userOrPermissions, checks = []) =>
  checks.length > 0 && checks.every((check) => can(userOrPermissions, check))

export const canAccessModule = (userOrPermissions, module) => {
  const modulePerms = getPermissions(userOrPermissions)?.[module]
  return !!modulePerms && Object.values(modulePerms).some((v) => v === true)
}

export const getModulePermissions = (userOrPermissions, module) => {
  const actions = MODULE_ACTIONS[module] || []
  return actions.reduce((acc, action) => {
    acc[action] = can(userOrPermissions, module, action)
    return acc
  }, {})
}
