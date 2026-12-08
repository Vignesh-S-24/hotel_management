import { getId, refName } from '../../../utils/apiData'

// API `inspectionType` values. Confirmed from API data: routine, common_area.
export const INSPECTION_TYPES = [
  { value: 'routine', label: 'Routine' },
  { value: 'common_area', label: 'Common Area' },
  { value: 'spot_check', label: 'Spot Check' },
  { value: 'follow_up', label: 'Follow-up' },
]

// API `overallStatus` enum (confirmed by backend validation): passed | attention_needed | failed.
export const OVERALL_STATUSES = [
  { value: 'passed', label: 'Passed', tone: 'success' },
  { value: 'attention_needed', label: 'Needs Attention', tone: 'warning' },
  { value: 'failed', label: 'Failed', tone: 'error' },
]

export const FLOOR_WALK_CHECKLIST = [
  'Corridor floor clean & polished',
  'Lighting working',
  'Dustbins cleared',
  'Fire exits & extinguishers clear',
  'HK carts parked properly',
  'No noise / odour issues',
]

const titleCase = (value) => String(value).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export const labelOf = (list, value) => list.find((o) => o.value === value)?.label || (value ? titleCase(value) : '—')

/** "Ground floor" for 0, "Floor N" otherwise. */
export const floorLabel = (floor) => {
  if (floor === '' || floor === null || floor === undefined) return ''
  return Number(floor) === 0 ? 'Ground floor' : `Floor ${floor}`
}

export const statusToneOf = (value) => OVERALL_STATUSES.find((o) => o.value === value)?.tone || 'neutral'

/** Normalizes a floor walk inspection from the API to the shape the UI renders. */
export const normalizeFloorWalk = (fw) => ({
  ...fw,
  id: getId(fw),
  floor: fw.floor ?? '',
  location: fw.location || '',
  roomNumber: fw.room?.roomNumber || fw.roomId?.roomNumber || fw.roomNumber || '',
  checklist: Array.isArray(fw.checklist) ? fw.checklist : [],
  issuesFound: Array.isArray(fw.issuesFound) ? fw.issuesFound : [],
  attachments: Array.isArray(fw.attachments) ? fw.attachments : [],
  inspectedBy: refName(fw.inspectedBy || fw.createdBy || fw.inspector),
  inspectedAt: fw.inspectedAt || fw.createdAt,
})
