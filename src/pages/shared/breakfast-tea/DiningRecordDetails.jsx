import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonButton from '../../../components/common/CommonButton'
import { useDiningRecord } from '../../../hooks/dining/useDiningHooks'
import { extractItem, refName } from '../../../utils/apiData'
import { formatDate, formatDateTime } from '../../../utils/formatDate'

const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '')

/** Drawer: GET /dining/:id */
export default function DiningRecordDetails({ recordId, onClose }) {
  const { data: res, isLoading } = useDiningRecord(recordId)
  const rec = extractItem(res, 'record', 'dining')

  const stats = rec
    ? [
        { label: 'Total Guests', value: rec.guestCount ?? 0 },
        { label: 'In-house Guests', value: rec.roomGuestsCount ?? '—' },
        { label: 'Walk-ins', value: rec.walkInCount ?? '—' },
        { label: 'Recorded By', value: refName(rec.recordedBy || rec.createdBy) },
      ]
    : []

  return (
    <CommonDrawer
      open={Boolean(recordId)}
      onClose={onClose}
      title={rec ? `${titleCase(rec.mealType)} · ${formatDate(rec.serviceDate)}` : 'Meal Record'}
      description={rec?.createdAt ? `Logged ${formatDateTime(rec.createdAt)}` : undefined}
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {isLoading || !rec ? (
        <p className="text-sm text-text-secondary">Loading…</p>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            {stats.map((s) => (
              <div key={s.label} className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">{s.label}</span>
                <span className="font-bold text-text-primary mt-0.5 block">{s.value}</span>
              </div>
            ))}
          </div>
          <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
            <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide">Remarks</span>
            <p className="text-text-secondary leading-relaxed">{rec.notes || 'No remarks recorded.'}</p>
          </div>
        </div>
      )}
    </CommonDrawer>
  )
}
