import { getId } from '../../../utils/apiData'
import { MAINTENANCE_CATEGORIES } from '../../../utils/constants'
import { formatStatusLabel } from '../../../utils/formatStatus'

export const STATUS_TONES = {
  pending: 'warning',
  assigned: 'info',
  in_progress: 'primary',
  completed: 'violet',
  verified: 'success',
  reopened: 'error',
}
export const statusTone = (s) => STATUS_TONES[s] || 'neutral'

export const PRIORITY_TONES = { urgent: 'error', high: 'warning', medium: 'info', low: 'neutral' }
export const priorityTone = (p) => PRIORITY_TONES[p] || 'neutral'

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'].map((v) => ({ value: v, label: formatStatusLabel(v) }))

// The API stores the lower-cased label (see MaintenancePage handleCreate).
export const CATEGORY_OPTIONS = MAINTENANCE_CATEGORIES.map((c) => ({ value: c.toLowerCase(), label: c }))
export const categoryLabel = (value) =>
  MAINTENANCE_CATEGORIES.find((c) => c.toLowerCase() === String(value || '').toLowerCase()) || formatStatusLabel(value)

/** Which actions make sense for a ticket in a given status. */
export const canAssign = (t) => ['pending', 'assigned', 'reopened'].includes(t.status)
export const canStart = (t) => ['pending', 'assigned', 'reopened'].includes(t.status)
export const canComplete = (t) => t.status === 'in_progress'
export const canReview = (t) => t.status === 'completed'

/** "Room 1021 · Floor 1", "Lobby", … */
export const placeLabel = (t) => {
  const room = t.room?.roomNumber || t.roomNumber
  const floor = t.room?.floor ?? t.floor
  if (room) return floor !== undefined && floor !== null && floor !== '' ? `Room ${room} · Floor ${floor}` : `Room ${room}`
  return t.location || t.commonArea || 'Common area'
}

/** Lifecycle for the stepper. `reopened` sends the ticket back to the start. */
export const STEPS = [
  { key: 'pending', label: 'Reported' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'verified', label: 'Verified' },
]
export const stepIndex = (status) => {
  if (status === 'reopened') return 0
  const i = STEPS.findIndex((s) => s.key === status)
  return i === -1 ? 0 : i
}

export const EVENT_TITLES = {
  pending: 'Ticket reported',
  assigned: 'Technician assigned',
  in_progress: 'Work started',
  completed: 'Marked completed',
  verified: 'Verified & closed',
  reopened: 'Reopened',
}

// Notes the API writes itself; the event title already says the same thing.
const GENERIC_NOTES = new Set([
  'maintenance ticket reported',
  'maintenance ticket assigned',
  'work started',
  'maintenance work started',
  'maintenance ticket completed',
])
export const meaningfulNote = (note) => {
  if (!note) return null
  const n = note.trim()
  return GENERIC_NOTES.has(n.toLowerCase()) ? null : n
}

/** Map of id → populated user ref, built from every ref the ticket carries. */
export const peopleOf = (t, users = []) => {
  const map = Object.fromEntries(users.map((u) => [getId(u), u]))
  ;[t?.reportedBy, t?.assignedTo, t?.verifiedBy].forEach((p) => {
    if (p && typeof p === 'object' && getId(p)) map[getId(p)] = p
  })
  ;(t?.comments || []).forEach((c) => {
    const a = c.author || c.user || c.createdBy
    if (a && typeof a === 'object' && getId(a)) map[getId(a)] = a
  })
  return map
}

export const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

export const fmtDuration = (ms) => {
  if (ms == null || Number.isNaN(ms) || ms < 0) return '—'
  const s = Math.round(ms / 1000)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m`
  return `${s}s`
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'
