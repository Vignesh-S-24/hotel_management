import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import { Skeleton } from '../../../components/common/CommonLoader'
import { timeAgo } from '../../../utils/formatDate'
import { formatMoney, getCashCheck, getShiftLabel, getStaff, isAcknowledged } from './handoverUtils'

const BAR =
  'flex flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between'

/** The most recent handover, whatever filters are set on the history below it. */
export default function LatestHandover({ handover, onView }) {
  const acknowledged = isAcknowledged(handover)
  const cashCheck = getCashCheck(handover)
  return (
    <section aria-label="Latest handover" className={BAR}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-text-primary">Latest handover</h2>
          <CommonBadge tone={acknowledged ? 'success' : 'warning'} dot>
            {acknowledged ? 'Acknowledged' : 'Not acknowledged'}
          </CommonBadge>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          {getShiftLabel(handover)}, {getStaff(handover.handedOverBy, 'Unknown staff').name} to{' '}
          {getStaff(handover.handedOverTo, 'the next shift').name}, {timeAgo(handover.createdAt)}
        </p>
      </div>
      <div className="flex items-center justify-between gap-6">
        <div>
          <p className="text-xs text-text-secondary">Cash in hand</p>
          <p className="text-sm font-semibold tabular-nums text-text-primary">
            {formatMoney(handover.cashAvailable, handover.currency)}{' '}
            <span className={`font-medium ${cashCheck.textClass}`}>({cashCheck.label})</span>
          </p>
        </div>
        <CommonButton size="sm" variant="secondary" onClick={onView}>
          View details
        </CommonButton>
      </div>
    </section>
  )
}

export function LatestHandoverSkeleton() {
  return (
    <div className={BAR} aria-hidden>
      <div className="space-y-2">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="flex items-center justify-between gap-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
    </div>
  )
}
