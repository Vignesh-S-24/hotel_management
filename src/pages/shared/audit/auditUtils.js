import {
  BarChart3,
  BedDouble,
  Boxes,
  ClipboardCheck,
  Cpu,
  KeyRound,
  ListChecks,
  Shirt,
  Sparkles,
  UserCog,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react'

const pick = (...values) => values.find((v) => v !== undefined && v !== null && v !== '')

const asObject = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null)

const ROLE_NAMES = { owner: 'Owner', supervisor: 'Supervisor', fo: 'Front Office', hk: 'Housekeeping' }

export const roleLabel = (role) => (role ? ROLE_NAMES[String(role).toLowerCase()] || humanize(role) : '')

export const humanize = (value = '') => {
  const str = String(value)
  // SCREAMING_CASE (e.g. LOGIN_SUCCESS) → lower first so it reads "Login Success".
  return (/[a-z]/.test(str) ? str : str.toLowerCase())
    .replace(/[._-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function readLogList(res) {
  const d = res?.data
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.logs)) return d.logs
  if (Array.isArray(d?.auditLogs)) return d.auditLogs
  if (Array.isArray(d?.items)) return d.items
  if (Array.isArray(res)) return res
  return []
}

export const readLogMeta = (res) => res?.meta || res?.data?.meta || null

export function normalizeLog(raw = {}) {
  const actor = asObject(raw.actor) || asObject(raw.actorId) || asObject(raw.user) || asObject(raw.performedBy)
  const entity = asObject(raw.entity) || asObject(raw.target)
  const actorName = pick(
    actor?.name,
    actor?.fullName,
    [actor?.firstName, actor?.lastName].filter(Boolean).join(' '),
    raw.actorName,
    actor?.email,
    typeof raw.user === 'string' ? raw.user : undefined,
  )
  return {
    id: pick(raw._id, raw.id),
    timestamp: pick(raw.createdAt, raw.timestamp, raw.date),
    actorId: pick(actor?._id, actor?.id, typeof raw.actorId === 'string' ? raw.actorId : undefined),
    actorName: actorName || 'System',
    actorRole: pick(actor?.role, raw.actorRole, raw.role),
    actorEmail: actor?.email,
    actorEmployeeId: actor?.employeeId,
    module: pick(raw.module, raw.resource, raw.entityType, entity?.type) || 'system',
    action: pick(raw.action, raw.event, raw.type) || 'activity',
    description: pick(raw.description, raw.message, raw.details, raw.summary),
    entityType: pick(raw.entityType, entity?.type, raw.resourceType),
    entityId: pick(raw.entityId, entity?._id, entity?.id, raw.resourceId),
    entityLabel: pick(entity?.name, entity?.roomNumber, raw.entityName),
    before: pick(raw.previousData, raw.before, raw.oldValue, raw.previous, raw.changes?.before, raw.changes?.from),
    after: pick(raw.updatedData, raw.after, raw.newValue, raw.current, raw.changes?.after, raw.changes?.to),
    changes: Array.isArray(raw.changes) ? raw.changes : null,
    metadata: asObject(raw.metadata) || asObject(raw.meta) || null,
    ip: pick(raw.ip, raw.ipAddress, raw.metadata?.ip),
    userAgent: pick(raw.userAgent, raw.metadata?.userAgent),
    method: pick(raw.method, raw.metadata?.method),
    path: pick(raw.path, raw.metadata?.path, raw.metadata?.url),
    requestId: pick(raw.requestId, raw.metadata?.requestId),
    raw,
  }
}

const MODULE_META = [
  { match: ['clean'], icon: Sparkles, tone: 'info', label: 'Cleaning' },
  { match: ['verif', 'inspect', 'floor', 'walk'], icon: ClipboardCheck, tone: 'violet', label: 'Inspection' },
  { match: ['room'], icon: BedDouble, tone: 'primary', label: 'Rooms' },
  { match: ['task'], icon: ListChecks, tone: 'primary', label: 'Tasks' },
  { match: ['maint', 'repair'], icon: Wrench, tone: 'warning', label: 'Maintenance' },
  { match: ['stock', 'suppl', 'inv'], icon: Boxes, tone: 'warning', label: 'Stock' },
  { match: ['laundry', 'linen'], icon: Shirt, tone: 'info', label: 'Laundry' },
  { match: ['dining', 'breakfast', 'meal', 'tea'], icon: UtensilsCrossed, tone: 'success', label: 'Dining' },
  { match: ['auth', 'login', 'session'], icon: KeyRound, tone: 'neutral', label: 'Auth' },
  { match: ['user', 'staff'], icon: UserCog, tone: 'violet', label: 'Users' },
  { match: ['report'], icon: BarChart3, tone: 'primary', label: 'Reports' },
]

export function moduleMeta(module = '') {
  const m = String(module).toLowerCase()
  const found = MODULE_META.find((x) => x.match.some((k) => m.includes(k)))
  return { icon: found?.icon || Cpu, tone: found?.tone || 'neutral', label: humanize(module) || 'System' }
}

export function actionTone(action = '') {
  const a = String(action).toLowerCase()
  if (/(delet|remov|reject|cancel|fail|block|deactiv)/.test(a)) return 'error'
  if (/(creat|add|approv|verif|complet|activ|resolv)/.test(a)) return 'success'
  if (/(login|logout|auth|password|token)/.test(a)) return 'info'
  if (/(assign|start|pause|resume)/.test(a)) return 'violet'
  if (/(updat|edit|chang|status|patch)/.test(a)) return 'primary'
  return 'neutral'
}

export const isCritical = (action) => actionTone(action) === 'error'

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || '?'

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
}

export function timeAgo(value) {
  if (!value) return ''
  const diff = Date.now() - new Date(value).getTime()
  if (Number.isNaN(diff)) return ''
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  return days < 30 ? `${days}d ago` : formatDateTime(value)
}

/** YYYY-MM-DD (local) → ISO bounds covering the whole local day. */
export function dayBounds(start, end) {
  const from = start ? new Date(`${start}T00:00:00`) : null
  const to = end ? new Date(`${end}T23:59:59.999`) : null
  return {
    fromDate: from && !Number.isNaN(from.getTime()) ? from.toISOString() : undefined,
    toDate: to && !Number.isNaN(to.getTime()) ? to.toISOString() : undefined,
  }
}

/** Changed fields between two snapshots: [{ field, from, to }]. */
export function diffFields(log) {
  if (log.changes) {
    return log.changes.map((c) => ({
      field: pick(c.field, c.path, c.key) || '—',
      from: pick(c.from, c.old, c.before, c.oldValue),
      to: pick(c.to, c.new, c.after, c.newValue),
    }))
  }
  const before = asObject(log.before)
  const after = asObject(log.after)
  if (!before && !after) return []
  const keys = [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])].filter(
    (k) => !['_id', '__v', 'updatedAt', 'createdAt'].includes(k),
  )
  return keys
    .filter((k) => JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k]))
    .map((k) => ({ field: k, from: before?.[k], to: after?.[k] }))
}

export const formatValue = (v) => {
  if (v === undefined || v === null || v === '') return '—'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

export function logsToCsv(logs) {
  const header = ['Date & Time', 'User', 'Role', 'Module', 'Action', 'Details', 'Entity', 'IP']
  const lines = logs.map((l) =>
    [
      formatDateTime(l.timestamp),
      l.actorName,
      l.actorRole,
      humanize(l.module),
      humanize(l.action),
      l.description,
      [l.entityType, l.entityLabel || l.entityId].filter(Boolean).join(' '),
      l.ip,
    ]
      .map(csvCell)
      .join(','),
  )
  return [header.map(csvCell).join(','), ...lines].join('\n')
}

/** "Chrome 158 · Windows 10/11 · Desktop" from a user-agent string. */
export function parseUserAgent(ua = '') {
  if (!ua) return null
  const browsers = [
    ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
    ['Opera', /OPR\/(\d+)/],
    ['Samsung Internet', /SamsungBrowser\/(\d+)/],
    ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
    ['Safari', /Version\/(\d+).*Safari/],
  ]
  const hit = browsers.find(([, re]) => re.test(ua))
  const browser = hit ? `${hit[0]} ${ua.match(hit[1])[1]}` : /PostmanRuntime/i.test(ua) ? 'Postman' : /okhttp|Dart|axios|curl/i.test(ua) ? 'API client' : 'Unknown browser'

  let os = 'Unknown OS'
  if (/Windows NT 10/.test(ua)) os = 'Windows 10/11'
  else if (/Windows NT/.test(ua)) os = 'Windows'
  else if (/Android ([\d.]+)/.test(ua)) os = `Android ${ua.match(/Android ([\d.]+)/)[1].split('.')[0]}`
  else if (/(iPhone|iPad).*OS (\d+)/.test(ua)) os = `iOS ${ua.match(/OS (\d+)/)[1]}`
  else if (/Mac OS X/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  const device = /iPad|Tablet/.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/.test(ua) ? 'Mobile' : 'Desktop'
  return { browser, os, device }
}

/** Plain-language sentence for an entry, used when the API sends no description. */
export function describeLog(log) {
  const who = log.actorName || 'Someone'
  const action = String(log.action || '').toUpperCase()
  const KNOWN = {
    LOGIN_SUCCESS: 'signed in successfully',
    LOGIN_FAILED: 'failed to sign in',
    LOGIN_FAILURE: 'failed to sign in',
    LOGOUT: 'signed out',
    PASSWORD_RESET: 'reset their password',
    PASSWORD_CHANGED: 'changed their password',
  }
  if (KNOWN[action]) return `${who} ${KNOWN[action]}.`
  const target = log.entityType ? ` on ${humanize(log.entityType)}${log.entityLabel ? ` ${log.entityLabel}` : ''}` : ''
  return `${who} performed “${humanize(log.action)}”${target}.`
}
