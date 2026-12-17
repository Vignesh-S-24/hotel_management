import { CheckCircle2 } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { Skeleton } from '../../../components/common/CommonLoader'
import DetailList from '../../../components/shared/DetailList'
import { useShiftHandover } from '../../../hooks/shiftHandovers/useShiftHandoversHooks'
import { extractItem } from '../../../utils/apiData'
import { formatDate, formatDateTime } from '../../../utils/formatDate'
import { formatStatusLabel } from '../../../utils/formatStatus'
import {
  formatMoney,
  getCashCheck,
  getShiftLabel,
  getShiftPeriod,
  getStaff,
  isAcknowledged,
  PAYMENT_STATUS_TONES,
  PRIORITY_TONES,
} from './handoverUtils'

const staffLabel = (staff) => [staff.name, staff.role, staff.employeeId].filter(Boolean).join(' · ')
const joinParts = (...parts) => parts.filter(Boolean).join(' · ')

function Section({ title, total, children }) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
        {total && <span className="text-sm font-semibold tabular-nums text-text-primary">{total}</span>}
      </div>
      {children}
    </section>
  )
}

function ItemList({ items, emptyText, renderItem }) {
  if (!items?.length) return <p className="text-sm text-text-secondary">{emptyText}</p>
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {items.map((item, index) => (
        <li key={item._id || index} className="px-3 py-3">
          {renderItem(item)}
        </li>
      ))}
    </ul>
  )
}

function Item({ title, badge, amount, lines }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <p className="break-words text-sm font-medium text-text-primary">{title}</p>
        {lines.filter(Boolean).map((line, index) => (
          <p key={index} className="break-words text-xs text-text-secondary">
            {line}
          </p>
        ))}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {amount && <span className="text-sm font-semibold tabular-nums text-text-primary">{amount}</span>}
        {badge}
      </div>
    </div>
  )
}

function CashRow({ label, value, strong = false, className = 'text-text-primary' }) {
  return (
    <div className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${strong ? 'font-semibold' : ''}`}>
      <dt className={strong ? 'text-text-primary' : 'text-text-secondary'}>{label}</dt>
      <dd className={`tabular-nums ${className}`}>{value}</dd>
    </div>
  )
}

function DetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading handover details" className="space-y-6">
      <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <div className="divide-y divide-border rounded-lg border border-border">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex justify-between px-3 py-2.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <div className="space-y-2 rounded-lg border border-border px-3 py-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-52" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Everything shown here comes from GET /shift-handovers/{id}. */
export default function HandoverDetailsDrawer({ handoverId, onClose, onAcknowledge }) {
  const { data, isFetching, refetch } = useShiftHandover(handoverId)
  const handover = extractItem(data)

  if (!handover) {
    return (
      <CommonDrawer open onClose={onClose} title="Handover details" width="sm:max-w-lg">
        {isFetching ? (
          <DetailsSkeleton />
        ) : (
          <CommonEmptyState
            variant="error"
            title="Could not load this handover"
            description="Check your connection and try again."
            action={
              <CommonButton variant="secondary" onClick={() => refetch()}>
                Retry
              </CommonButton>
            }
          />
        )}
      </CommonDrawer>
    )
  }

  const acknowledged = isAcknowledged(handover)
  const money = (amount) => formatMoney(amount, handover.currency)
  const cashCheck = getCashCheck(handover)

  return (
    <CommonDrawer
      open
      onClose={onClose}
      title={getShiftLabel(handover)}
      description={joinParts(handover.handoverNumber, getShiftPeriod(handover))}
      width="sm:max-w-lg"
      footer={
        !acknowledged && (
          <CommonButton icon={CheckCircle2} onClick={() => onAcknowledge(handover)}>
            Acknowledge handover
          </CommonButton>
        )
      }
    >
      <div className="space-y-6">
        <DetailList
          items={[
            ['Handed over by', staffLabel(getStaff(handover.handedOverBy, 'Unknown staff'))],
            ['Handed over to', staffLabel(getStaff(handover.handedOverTo, 'Not assigned'))],
            ['Submitted', formatDateTime(handover.createdAt)],
            [
              'Acknowledged',
              acknowledged
                ? joinParts(getStaff(handover.acknowledgedBy, '').name, formatDateTime(handover.acknowledgedAt))
                : 'Not yet',
            ],
            handover.acknowledgementNotes && ['Acknowledgement notes', handover.acknowledgementNotes],
          ]}
        />

        <Section title="Cash count">
          <dl className="divide-y divide-border rounded-lg border border-border">
            <CashRow label="Opening cash" value={money(handover.openingCash)} />
            <CashRow label="Collected" value={`+ ${money(handover.cashCollected)}`} />
            <CashRow label="Spent" value={`− ${money(handover.cashSpent)}`} />
            <CashRow label="Expected cash" value={money(handover.expectedClosingCash)} strong />
            <CashRow label="Cash in hand" value={money(handover.cashAvailable)} strong />
            <CashRow label="Difference" value={cashCheck.label} strong className={cashCheck.textClass} />
          </dl>
        </Section>

        <Section
          title="Payments due"
          total={handover.pendingPayments?.length > 0 && money(handover.totalPendingAmount)}
        >
          <ItemList
            items={handover.pendingPayments}
            emptyText="No payments due."
            renderItem={(p) => (
              <Item
                title={p.payerName}
                amount={money(p.outstandingAmount)}
                badge={
                  p.status && (
                    <CommonBadge tone={PAYMENT_STATUS_TONES[p.status]}>{formatStatusLabel(p.status)}</CommonBadge>
                  )
                }
                lines={[
                  joinParts(p.roomNumber && `Room ${p.roomNumber}`, p.contactInfo),
                  `Paid ${money(p.paidAmount)} of ${money(p.amountDue)}`,
                  p.dueDate && `Due ${formatDate(p.dueDate)}`,
                  p.description,
                ]}
              />
            )}
          />
        </Section>

        <Section title="Purchases" total={handover.purchases?.length > 0 && money(handover.totalPurchasesAmount)}>
          <ItemList
            items={handover.purchases}
            emptyText="No purchases in this shift."
            renderItem={(p) => (
              <Item
                title={p.itemName}
                amount={money(p.totalAmount)}
                lines={[
                  p.unitPrice != null ? `${p.quantity ?? 1} × ${money(p.unitPrice)}` : `Quantity ${p.quantity ?? 1}`,
                  joinParts(p.vendor, p.category),
                  joinParts(
                    p.paymentMethod && `Paid by ${formatStatusLabel(p.paymentMethod).toLowerCase()}`,
                    p.receiptNumber && `Receipt ${p.receiptNumber}`,
                  ),
                  p.notes,
                ]}
              />
            )}
          />
        </Section>

        <Section title="Pending tasks">
          <ItemList
            items={handover.pendingTasks}
            emptyText="No pending tasks."
            renderItem={(t) => (
              <Item
                title={t.title}
                badge={
                  t.priority && (
                    <CommonBadge tone={PRIORITY_TONES[t.priority]}>{formatStatusLabel(t.priority)} priority</CommonBadge>
                  )
                }
                lines={[
                  joinParts(
                    t.roomNumber && `Room ${t.roomNumber}`,
                    t.assignedTo && `Assigned to ${getStaff(t.assignedTo, 'unknown staff').name}`,
                  ),
                  t.dueAt && `Due ${formatDateTime(t.dueAt)}`,
                  t.description,
                ]}
              />
            )}
          />
        </Section>

        {handover.notes && (
          <Section title="Notes">
            <p className="whitespace-pre-wrap break-words text-sm text-text-primary">{handover.notes}</p>
          </Section>
        )}
      </div>
    </CommonDrawer>
  )
}
