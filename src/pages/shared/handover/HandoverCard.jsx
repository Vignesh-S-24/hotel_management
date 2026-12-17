import { ArrowRight, CheckCircle2 } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import { Skeleton } from '../../../components/common/CommonLoader'
import { formatDateTime } from '../../../utils/formatDate'
import { formatMoney, getCashCheck, getShiftLabel, getShiftPeriod, getStaff, isAcknowledged } from './handoverUtils'

const CARD = 'flex flex-col rounded-xl border border-border bg-surface'
const FIGURES = 'grid grid-cols-2 gap-x-4 gap-y-4 border-y border-border px-4 py-4 sm:grid-cols-4 sm:px-5'

function Person({ label, staff }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="truncate text-sm font-semibold text-text-primary">{staff.name}</p>
      {staff.role && <p className="truncate text-xs text-text-secondary">{staff.role}</p>}
    </div>
  )
}

function Figure({ label, value, hint, hintClass = 'text-text-secondary' }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="mt-0.5 truncate text-base font-semibold tabular-nums text-text-primary">{value}</p>
      {hint && <p className={`mt-0.5 text-xs ${hintClass}`}>{hint}</p>}
    </div>
  )
}

const countLabel = (count, singular, plural) => `${count} ${count === 1 ? singular : plural}`

export default function HandoverCard({ handover, onView, onAcknowledge }) {
  const acknowledged = isAcknowledged(handover)
  const { currency } = handover
  const cashCheck = getCashCheck(handover)
  const payments = handover.pendingPayments?.length ?? 0
  const purchases = handover.purchases?.length ?? 0
  const tasks = handover.pendingTasks ?? []
  const urgentTasks = tasks.filter((t) => t.priority === 'urgent' || t.priority === 'high').length

  return (
    <article className={CARD}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-text-primary">{getShiftLabel(handover)}</h3>
          <p className="mt-0.5 text-xs text-text-secondary">{getShiftPeriod(handover)}</p>
        </div>
        <CommonBadge tone={acknowledged ? 'success' : 'warning'} dot>
          {acknowledged ? 'Acknowledged' : 'Not acknowledged'}
        </CommonBadge>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 px-4 py-4 sm:px-5">
        <Person label="Handed over by" staff={getStaff(handover.handedOverBy, 'Unknown staff')} />
        <ArrowRight className="h-4 w-4 self-center text-text-secondary" aria-hidden />
        <Person label="Handed over to" staff={getStaff(handover.handedOverTo, 'Not assigned')} />
      </div>

      <div className={FIGURES}>
        <Figure
          label="Cash in hand"
          value={formatMoney(handover.cashAvailable, currency)}
          hint={cashCheck.label}
          hintClass={`font-medium ${cashCheck.textClass}`}
        />
        <Figure
          label="Payments due"
          value={formatMoney(handover.totalPendingAmount, currency)}
          hint={countLabel(payments, 'guest', 'guests')}
        />
        <Figure
          label="Purchases"
          value={formatMoney(handover.totalPurchasesAmount, currency)}
          hint={countLabel(purchases, 'item', 'items')}
        />
        <Figure
          label="Pending tasks"
          value={tasks.length}
          hint={urgentTasks > 0 ? `${urgentTasks} high priority` : undefined}
          hintClass="font-medium text-warning"
        />
      </div>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0 text-xs text-text-secondary">
          <p className="truncate font-medium">{handover.handoverNumber}</p>
          <p>Submitted {formatDateTime(handover.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <CommonButton size="sm" variant="secondary" onClick={onView}>
            View details
          </CommonButton>
          {!acknowledged && onAcknowledge && (
            <CommonButton size="sm" icon={CheckCircle2} onClick={onAcknowledge}>
              Acknowledge
            </CommonButton>
          )}
        </div>
      </footer>
    </article>
  )
}

/** Same layout as HandoverCard, so nothing jumps when the data arrives. */
export function HandoverCardSkeleton() {
  return (
    <div className={CARD} aria-hidden>
      <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="h-5 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 px-4 py-4 sm:px-5">
        {[0, 1].map((i) => (
          <div key={i} className={`space-y-2 ${i === 1 ? 'col-start-3' : ''}`}>
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      <div className={FIGURES}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-3 w-14" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="space-y-2">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
    </div>
  )
}
