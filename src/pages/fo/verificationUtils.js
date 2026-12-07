import { ROOM_STATUS, ROOM_STATUS_LABELS } from '../../utils/constants'

// What the front office checks before a room goes to Ready
// (sent as checklist[].item to POST /room-verification/{roomId}/verify).
export const INSPECTION_ITEMS = [
  'Bed made & linen fresh',
  'Bathroom clean',
  'Floor clean, no dust',
  'Amenities stocked',
  'Towels replaced',
  'AC, lights & TV working',
  'Door lock working',
  'Room smells fresh',
]

export const REJECTION_REASONS = ['Bathroom not clean', 'Dust remaining', 'Amenities missing', 'Linen not changed', 'Bad smell']

export const ROOM_STATUS_TONES = {
  [ROOM_STATUS.AVAILABLE]: 'success',
  [ROOM_STATUS.READY]: 'success',
  [ROOM_STATUS.INSPECTION_PENDING]: 'violet',
  [ROOM_STATUS.RE_CLEANING_REQUIRED]: 'error',
  [ROOM_STATUS.CLEANING_IN_PROGRESS]: 'primary',
  [ROOM_STATUS.CLEANING_ASSIGNED]: 'warning',
  [ROOM_STATUS.CLEANING_REQUIRED]: 'warning',
  [ROOM_STATUS.CLEANING_COMPLETED]: 'info',
  [ROOM_STATUS.NOT_AVAILABLE]: 'neutral',
}

export const roomStatusLabel = (status) =>
  ROOM_STATUS_LABELS[status] || (status ? String(status).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '—')

export const RESULT_META = {
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'error' },
}

export const resultMeta = (result) =>
  RESULT_META[result] || { label: result ? String(result).replace(/_/g, ' ') : '—', tone: 'neutral' }

/** Rooms API: `data` is the list, `meta` carries { page, limit, total, totalPages, hasNextPage }. */
export const readList = (res) => {
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res?.data?.rooms)) return res.data.rooms
  if (Array.isArray(res)) return res
  return []
}

export const readMeta = (res) => res?.meta || res?.data?.meta || null

export const normalizeRoom = (r) => ({
  ...r,
  id: r._id || r.id,
  number: r.roomNumber || r.number,
  type: r.roomType || r.type,
})

export const timeAgo = (value) => {
  if (!value) return '—'
  const diff = (Date.now() - new Date(value).getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} d ago`
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '—'

export const isToday = (value) => {
  if (!value) return false
  const d = new Date(value)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
}
