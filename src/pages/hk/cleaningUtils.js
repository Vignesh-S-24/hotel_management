import { DIGITAL_CHECKLIST_SECTIONS } from '../../utils/constants'

export const CLEANING_TYPE_OPTIONS = [
  { value: 'checkout_cleaning', label: 'Checkout cleaning' },
  { value: 'full_cleaning', label: 'Full cleaning' },
  { value: 'floor_cleaning', label: 'Floor cleaning' },
  { value: 'full_change', label: 'Full change' },
]

const TYPE_LABELS = {
  ...Object.fromEntries(CLEANING_TYPE_OPTIONS.map((o) => [o.value, o.label])),
  checkout: 'Checkout cleaning',
}

export const humanize = (value = '') =>
  String(value)
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase())

export const cleaningTypeLabel = (type) => (type ? TYPE_LABELS[type] || humanize(type) : '')

export const SESSION_STATUS_TONES = {
  completed: 'success',
  paused: 'warning',
  in_progress: 'primary',
  started: 'primary',
  active: 'primary',
  resumed: 'primary',
}

export const sessionStatusTone = (status) => SESSION_STATUS_TONES[status] || 'neutral'

/** Normalises GET /cleaning/history: `data.sessions`, `data.items` or a bare array. */
export const readHistoryList = (res) => {
  const d = res?.data
  if (Array.isArray(d?.sessions)) return d.sessions
  if (Array.isArray(d?.items)) return d.items
  if (Array.isArray(d)) return d
  return []
}

export const readHistoryTotal = (res) => {
  const d = res?.data
  const n = res?.meta?.total ?? d?.pagination?.total ?? d?.total ?? d?.meta?.total ?? res?.pagination?.total ?? res?.total
  return typeof n === 'number' ? n : null
}

export const sessionId = (s) => s?._id || s?.id || null

export const formatDuration = (totalSec) => {
  const sec = Math.max(0, Math.floor(totalSec || 0))
  const hrs = Math.floor(sec / 3600)
  const mins = Math.floor((sec % 3600) / 60)
  const secs = sec % 60
  const mmss = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  return hrs > 0 ? `${hrs}:${mmss}` : mmss
}

/** Readable duration for history views: "45s", "1m 15s", "1h 05m". (formatDuration stays timer-style.) */
export const formatDurationText = (totalSec) => {
  if (totalSec === null || totalSec === undefined || Number.isNaN(totalSec)) return '—'
  const sec = Math.max(0, Math.round(totalSec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`
  if (m) return s ? `${m}m ${s}s` : `${m}m`
  return `${s}s`
}

export const sessionDurationSeconds = (s) => {
  const direct = [s?.activeDurationSeconds, s?.durationSeconds, s?.totalDurationSeconds, s?.elapsedSeconds].find(
    (v) => typeof v === 'number',
  )
  if (direct !== undefined) return direct
  if (typeof s?.durationMinutes === 'number') return s.durationMinutes * 60
  const end = s?.completedAt || s?.endedAt
  if (s?.startedAt && end) return (Date.parse(end) - Date.parse(s.startedAt)) / 1000
  return null
}

export const CHECKLIST_SECTIONS = [
  { key: 'bedroom', title: 'Bedroom' },
  { key: 'bathroom', title: 'Bathroom' },
  { key: 'amenities', title: 'Amenities' },
  { key: 'general', title: 'General checks' },
]

export const TEMPLATE_ITEMS = CHECKLIST_SECTIONS.flatMap((s) =>
  (DIGITAL_CHECKLIST_SECTIONS[s.key] || []).map((i) => ({
    code: i.id,
    label: i.label,
    required: Boolean(i.mandatory),
    section: s.key,
  })),
)

export const TEMPLATE_BY_CODE = Object.fromEntries(TEMPLATE_ITEMS.map((i) => [i.code, i]))
