import { getId, refName } from '../../../utils/apiData'

// API `itemType` values (api-docs example: "bedsheet").
export const LAUNDRY_ITEM_TYPES = [
  { value: 'bedsheet', label: 'Bedsheet' },
  { value: 'pillowcase', label: 'Pillowcase' },
  { value: 'bath_towel', label: 'Bath Towel' },
  { value: 'hand_towel', label: 'Hand Towel' },
  { value: 'duvet_cover', label: 'Duvet Cover' },
  { value: 'bathrobe', label: 'Bathrobe' },
  { value: 'tablecloth', label: 'Tablecloth' },
  { value: 'other', label: 'Other' },
]

export const itemTypeLabel = (value) =>
  LAUNDRY_ITEM_TYPES.find((t) => t.value === value)?.label ||
  (value ? String(value).replace(/_/g, ' ') : '—')

const SENT_STATUSES = ['sent', 'sent_for_laundry', 'in_wash', 'partially_returned']
const CLOSED_STATUSES = ['returned', 'fresh', 'completed']

export const canSend = (b) => !SENT_STATUSES.includes(b.status) && !CLOSED_STATUSES.includes(b.status)
export const canReturn = (b) => SENT_STATUSES.includes(b.status)
export const canMarkFresh = (b) => b.status === 'returned' || b.status === 'partially_returned'

export const statusTone = (status) => {
  if (status === 'fresh' || status === 'completed') return 'success'
  if (status === 'returned') return 'violet'
  if (SENT_STATUSES.includes(status)) return 'info'
  return 'warning'
}

export const statusLabel = (status) =>
  status ? String(status).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Collected'

/** Normalizes a laundry batch from the API to the shape the UI renders. */
export const normalizeBatch = (b) => ({
  ...b,
  id: getId(b),
  itemType: b.itemType,
  totalQuantity: Number(b.totalQuantity ?? 0),
  sentQuantity: Number(b.sentQuantity ?? 0),
  returnedQuantity: Number(b.returnedQuantity ?? 0),
  damagedQuantity: Number(b.damagedQuantity ?? 0),
  roomId: getId(b.room) || getId(b.roomId) || (typeof b.roomId === 'string' ? b.roomId : ''),
  roomNumber: b.room?.roomNumber || b.roomId?.roomNumber || b.roomNumber || '',
  assignedToId: getId(b.assignedTo) || (typeof b.assignedTo === 'string' ? b.assignedTo : ''),
  assignedToName: refName(b.assignedTo, 'Unassigned'),
  vendorName: b.vendorName || '',
  notes: b.notes || '',
})
