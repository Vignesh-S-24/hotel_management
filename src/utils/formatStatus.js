const STATUS_LABELS = {
  not_available: 'Occupied',
  available: 'Available',
  occupied: 'Occupied',
  checkout_pending: 'Checkout Pending',
  cleaning_pending: 'Needs Cleaning',
  cleaning_required: 'Needs Cleaning',
  cleaning_assigned: 'Cleaning Assigned',
  cleaning_in_progress: 'Cleaning In Progress',
  cleaning_completed: 'Cleaning Done',
  verification_pending: 'Inspection Pending',
  inspection_pending: 'Inspection Pending',
  reclean_required: 'Re-clean Required',
  re_cleaning_required: 'Re-clean Required',
  ready: 'Ready',
  in_progress: 'In Progress',
  completed: 'Completed',
  verified: 'Verified',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  rework_required: 'Rework Required',
  assigned: 'Assigned',
  resolved: 'Resolved',
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  urgent: 'Urgent',
}

export function formatStatusLabel(value) {
  if (value == null || value === '') return '—'
  const key = String(value).trim().toLowerCase()
  if (STATUS_LABELS[key]) return STATUS_LABELS[key]
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
