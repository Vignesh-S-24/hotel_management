import { getId, refName } from '../../../utils/apiData'

export const INSPECTION_TYPES = [
  { value: 'routine', label: 'Routine' },
  { value: 'common_area', label: 'Common Area' },
  { value: 'spot_check', label: 'Spot Check' },
  { value: 'follow_up', label: 'Follow-up' },
]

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
  // Populated user ref ({ name, employeeId, role }) when the API provides one.
  inspectorRef: [fw.inspector, fw.inspectedBy, fw.createdBy].find((r) => r && typeof r === 'object') || null,
  inspectedAt: fw.inspectedAt || fw.createdAt,
})

/** `issuesFound` items may be plain strings or objects ({ description, severity, ... }). */
export const issueText = (issue) =>
  typeof issue === 'string' ? issue : issue?.description || issue?.issue || issue?.title || issue?.note || '—'

/** `attachments` items may be plain URLs or objects ({ url, filename, mimeType }). */
export const attachmentOf = (a) => {
  const url = typeof a === 'string' ? a : a?.url || a?.path || ''
  const filename = (typeof a === 'object' && (a?.filename || a?.originalName)) || url.split('/').pop() || 'File'
  const mimeType = (typeof a === 'object' && a?.mimeType) || ''
  const isImage = mimeType.startsWith('image/') || /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url)
  return { url, filename, isImage }
}

export const checklistScore = (checklist) => {
  const total = checklist.length
  const passed = checklist.filter((c) => c.passed).length
  return { total, passed, percent: total ? Math.round((passed / total) * 100) : null }
}
