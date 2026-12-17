import { ROLE_LABELS } from '../../../utils/constants'
import { formatDate, formatTime } from '../../../utils/formatDate'
import { formatStatusLabel } from '../../../utils/formatStatus'

export const PAYMENT_STATUS_TONES = { pending: 'warning', partial: 'info', overdue: 'error' }
export const PRIORITY_TONES = { low: 'neutral', medium: 'info', high: 'warning', urgent: 'error' }

export const formatMoney = (amount, currency = 'THB') => {
  const value = Number(amount || 0)
  const minimumFractionDigits = Number.isInteger(value) ? 0 : 2
  return `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits, maximumFractionDigits: 2 })}`
}

export const isAcknowledged = (handover) => handover.status === 'acknowledged' || Boolean(handover.acknowledgedAt)

export const getShiftLabel = (handover) => `${formatStatusLabel(handover.shiftName || 'custom')} shift`

export const getStaff = (ref, fallback) =>
  ref && typeof ref === 'object'
    ? { name: ref.name || fallback, role: ROLE_LABELS[ref.role] || ref.role, employeeId: ref.employeeId }
    : { name: fallback }

export const getShiftPeriod = ({ shiftDate, shiftStartTime, shiftEndTime, createdAt }) => {
  const date = formatDate(shiftDate || shiftStartTime || createdAt)
  const times = [shiftStartTime, shiftEndTime].filter(Boolean).map(formatTime)
  return [date, [...new Set(times)].join(' – ')].filter(Boolean).join(' · ')
}

export const getCashCheck = ({ cashVariance, currency }) => {
  const variance = Number(cashVariance || 0)
  if (variance < 0) return { tone: 'error', textClass: 'text-error', label: `${formatMoney(-variance, currency)} short` }
  if (variance > 0) return { tone: 'warning', textClass: 'text-warning', label: `${formatMoney(variance, currency)} over` }
  return { tone: 'success', textClass: 'text-success', label: 'Cash matches' }
}
