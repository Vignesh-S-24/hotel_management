import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  ClipboardList,
  MessageSquareText,
  PackageCheck,
  Send,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import CommonInput from '../../../components/common/CommonInput'
import { Skeleton } from '../../../components/common/CommonLoader'
import {
  useApproveStockRequest,
  useIssueStockRequest,
  useRejectStockRequest,
  useStockRequest,
} from '../../../hooks/stock/useStockHooks'
import { extractItem, getId } from '../../../utils/apiData'
import { formatStatusLabel } from '../../../utils/formatStatus'
import { STOCK_REQUEST_STATUS_TONE, normalizeStockRequest } from './stockUtils'

const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

const personOf = (ref) => (ref && typeof ref === 'object' ? ref : null)

/* ---------- pieces ---------- */

function Section({ icon: Icon, title, right, children }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
          <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
          {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  )
}

/** Requested → Approved → Issued, or Requested → Rejected. */
function Stepper({ status }) {
  const rejected = status === 'rejected'
  const steps = rejected ? ['Requested', 'Rejected'] : ['Requested', 'Approved', 'Issued']
  const current = rejected ? 1 : { pending: 0, approved: 1, issued: 2 }[status] ?? 0
  const last = steps.length - 1
  return (
    <ol className="flex items-center">
      {steps.map((label, i) => {
        const done = i < current || (i === current && i === last)
        const active = i === current && !done
        const isRejectStep = rejected && i === 1
        return (
          <li key={label} className={`flex items-center ${i < last ? 'flex-1' : ''}`}>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ring-inset ${
                  isRejectStep
                    ? 'bg-error text-white ring-error'
                    : done
                      ? 'bg-success text-white ring-success'
                      : active
                        ? 'bg-primary text-white ring-primary'
                        : 'bg-surface-muted text-text-secondary ring-border'
                }`}
              >
                {isRejectStep ? <X className="h-3.5 w-3.5" aria-hidden /> : done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
              <span className={`text-[10px] font-medium ${done || active || isRejectStep ? 'text-text-primary' : 'text-text-secondary'}`}>
                {label}
              </span>
            </div>
            {i < last && (
              <span
                className={`mx-2 mb-4 h-0.5 flex-1 rounded-full ${
                  i < current ? (rejected ? 'bg-error' : 'bg-success') : 'bg-border'
                }`}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}

const Qty = ({ value, unit, tone }) =>
  value === null || value === undefined ? (
    <span className="text-text-secondary">—</span>
  ) : (
    <span className={`font-semibold tabular-nums ${tone || 'text-text-primary'}`}>
      {value}
      {unit && <span className="ml-0.5 text-[10px] font-normal text-text-secondary">{unit}</span>}
    </span>
  )

/* ---------- skeleton ---------- */

function RequestSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading stock request">
      <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-44" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="flex items-center">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`flex items-center ${i < 2 ? 'flex-1' : ''}`}>
              <div className="flex flex-col items-center gap-1">
                <Skeleton className="h-7 w-7 rounded-full" />
                <Skeleton className="h-2.5 w-14" />
              </div>
              {i < 2 && <Skeleton className="mx-2 mb-4 h-0.5 flex-1" />}
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-3">
              <Skeleton className={`h-4 ${['w-32', 'w-24', 'w-28'][i]}`} />
              <Skeleton className="ml-auto h-4 w-8" />
              <Skeleton className="h-4 w-8" />
              <Skeleton className="h-4 w-8" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  )
}

/* ---------- drawer ---------- */

/**
 * GET /stock/requests/:id with reviewer actions:
 *   pending  → approve { reviewNotes, approvedItems[] } / reject { reviewNotes }
 *   approved → issue   { items: [{ stockItemId, issueQuantity }], notes }
 * The `request` prop is only used for its id; everything displayed comes from the API.
 */
export default function StockRequestDetailsDrawer({ request, onClose, canReview = false }) {
  const requestId = getId(request)
  const query = useStockRequest(requestId)
  const approveMutation = useApproveStockRequest()
  const rejectMutation = useRejectStockRequest()
  const issueMutation = useIssueStockRequest()

  const [mode, setMode] = useState(null) // 'approve' | 'reject' | 'issue'
  const [notes, setNotes] = useState('')
  const [quantities, setQuantities] = useState({})
  const [notesError, setNotesError] = useState('')

  const raw = useMemo(() => {
    const r = extractItem(query.data, 'request', 'stockRequest')
    return r && getId(r) ? r : null
  }, [query.data])
  const detail = useMemo(() => (raw ? normalizeStockRequest(raw) : null), [raw])

  useEffect(() => {
    setMode(null)
    setNotes('')
    setNotesError('')
    setQuantities({})
  }, [requestId])

  if (!requestId) return null

  const openMode = (next) => {
    setMode(next)
    setNotes('')
    setNotesError('')
    setQuantities(
      Object.fromEntries(
        detail.items.map((l) => [l.stockItemId, next === 'issue' ? l.approvedQuantity ?? l.requestedQuantity : l.requestedQuantity]),
      ),
    )
  }

  const setQty = (stockItemId, value) => setQuantities((q) => ({ ...q, [stockItemId]: value }))

  const handleSubmit = async () => {
    try {
      if (mode === 'reject') {
        if (!notes.trim()) {
          setNotesError('A reason is required to reject a request')
          return
        }
        await rejectMutation.mutateAsync({ id: detail.id, data: { reviewNotes: notes.trim() } })
      } else if (mode === 'approve') {
        await approveMutation.mutateAsync({
          id: detail.id,
          data: {
            ...(notes.trim() ? { reviewNotes: notes.trim() } : {}),
            approvedItems: detail.items.map((l) => ({
              stockItemId: l.stockItemId,
              approvedQuantity: Number(quantities[l.stockItemId] ?? 0),
            })),
          },
        })
      } else if (mode === 'issue') {
        await issueMutation.mutateAsync({
          id: detail.id,
          data: {
            items: detail.items.map((l) => ({
              stockItemId: l.stockItemId,
              issueQuantity: Number(quantities[l.stockItemId] ?? 0),
            })),
            ...(notes.trim() ? { notes: notes.trim() } : {}),
          },
        })
      }
      setMode(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const submitting = approveMutation.isPending || rejectMutation.isPending || issueMutation.isPending
  const qtyLabel = mode === 'issue' ? 'Issue' : 'Approve'

  const footer = !detail ? (
    <CommonButton variant="secondary" onClick={onClose}>
      Close
    </CommonButton>
  ) : mode ? (
    <>
      <CommonButton variant="secondary" onClick={() => setMode(null)} disabled={submitting}>
        Back
      </CommonButton>
      <CommonButton variant={mode === 'reject' ? 'danger' : 'success'} loading={submitting} onClick={handleSubmit}>
        {mode === 'reject' ? 'Confirm reject' : mode === 'approve' ? 'Confirm approve' : 'Confirm issue'}
      </CommonButton>
    </>
  ) : (
    <>
      {canReview && detail.status === 'pending' && (
        <>
          <CommonButton variant="outline" icon={XCircle} className="text-error hover:border-error/40 hover:bg-error-soft" onClick={() => openMode('reject')}>
            Reject
          </CommonButton>
          <CommonButton variant="success" icon={CheckCircle2} onClick={() => openMode('approve')}>
            Approve
          </CommonButton>
        </>
      )}
      {canReview && detail.status === 'approved' && (
        <CommonButton icon={PackageCheck} onClick={() => openMode('issue')}>
          Issue stock
        </CommonButton>
      )}
      <CommonButton variant="secondary" onClick={onClose}>
        Close
      </CommonButton>
    </>
  )

  const requester = personOf(raw?.requestedBy || raw?.employee)
  const reviewer = personOf(raw?.reviewedBy || raw?.approvedBy)
  const reviewedAt = raw?.reviewedAt || raw?.approvedAt || raw?.rejectedAt
  const issuedAt = raw?.issuedAt
  const totalRequested = detail ? detail.items.reduce((sum, l) => sum + (Number(l.requestedQuantity) || 0), 0) : 0

  return (
    <CommonDrawer
      open
      onClose={onClose}
      title={detail ? `Stock request${raw?.requestNumber ? ` ${raw.requestNumber}` : ''}` : 'Stock request'}
      description={detail ? `${detail.items.length} item${detail.items.length === 1 ? '' : 's'} · ${totalRequested} units requested` : 'Loading request…'}
      width="sm:max-w-xl"
      footer={footer}
    >
      {query.isError ? (
        <CommonEmptyState
          variant="error"
          compact
          title="Couldn't load this request"
          description="Check your connection and try again."
          action={
            <CommonButton variant="secondary" onClick={() => query.refetch()}>
              Retry
            </CommonButton>
          }
        />
      ) : query.isLoading || !detail ? (
        <RequestSkeleton />
      ) : (
        <div className="space-y-5 text-xs">
          {/* Summary */}
          <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-card">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                {initials(detail.requestedByName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-text-primary">{detail.requestedByName}</p>
                <p className="truncate text-[11px] text-text-secondary">
                  {[requester?.employeeId && `ID ${requester.employeeId}`, requester?.role && formatStatusLabel(requester.role), fmtDateTime(detail.requestDate)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <CommonBadge tone={STOCK_REQUEST_STATUS_TONE[detail.status] || 'neutral'} dot>
                {formatStatusLabel(detail.status)}
              </CommonBadge>
            </div>
            <Stepper status={detail.status} />
          </div>

          {/* Items */}
          <Section icon={ClipboardList} title="Items" right={<span className="text-[11px] text-text-secondary">{detail.items.length}</span>}>
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <table className="w-full text-left">
                <thead className="bg-surface-muted text-[10px] uppercase tracking-wider text-text-secondary">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Item</th>
                    <th className="px-3 py-2 text-right font-semibold">Requested</th>
                    <th className="px-3 py-2 text-right font-semibold">Approved</th>
                    <th className="px-3 py-2 text-right font-semibold">Issued</th>
                    {mode && mode !== 'reject' && <th className="w-24 px-3 py-2 text-right font-semibold">{qtyLabel}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {detail.items.map((l) => (
                    <tr key={l.stockItemId || l.itemName} className="align-middle">
                      <td className="px-3 py-2.5 font-medium text-text-primary">{l.itemName}</td>
                      <td className="px-3 py-2.5 text-right">
                        <Qty value={l.requestedQuantity} unit={l.unit} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Qty value={l.approvedQuantity} unit={l.unit} tone="text-info" />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Qty value={l.issuedQuantity} unit={l.unit} tone="text-success" />
                      </td>
                      {mode && mode !== 'reject' && (
                        <td className="px-3 py-1.5">
                          <CommonInput
                            type="number"
                            min="0"
                            aria-label={`${qtyLabel} quantity for ${l.itemName}`}
                            value={quantities[l.stockItemId] ?? ''}
                            onChange={(e) => setQty(l.stockItemId, e.target.value)}
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* Notes */}
          <Section icon={MessageSquareText} title="Notes">
            <div className="space-y-2">
              <div className="rounded-xl border-l-2 border-primary bg-surface-muted px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-text-secondary">From requester</p>
                <p className={`mt-0.5 whitespace-pre-line break-words ${detail.notes ? 'text-text-primary' : 'text-text-secondary'}`}>
                  {detail.notes || 'No notes added.'}
                </p>
              </div>
              {(detail.reviewNotes || detail.reviewedByName) && (
                <div
                  className={`rounded-xl border-l-2 px-3 py-2.5 ${
                    detail.status === 'rejected' ? 'border-error bg-error-soft' : 'border-success bg-success-soft'
                  }`}
                >
                  <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                    Review{detail.reviewedByName ? ` · ${detail.reviewedByName}` : ''}
                    {reviewedAt ? ` · ${fmtDateTime(reviewedAt)}` : ''}
                  </p>
                  <p className={`mt-0.5 whitespace-pre-line break-words ${detail.reviewNotes ? 'text-text-primary' : 'text-text-secondary'}`}>
                    {detail.reviewNotes || 'No review notes.'}
                  </p>
                </div>
              )}
            </div>
          </Section>

          {/* People & dates */}
          <Section icon={UserRound} title="Record">
            <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
              {[
                ['Requested', fmtDateTime(detail.requestDate)],
                ['Reviewed by', reviewer?.name || detail.reviewedByName],
                ['Reviewed', fmtDateTime(reviewedAt)],
                ['Issued', fmtDateTime(issuedAt)],
                ['Last updated', fmtDateTime(raw?.updatedAt)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <dt className="text-text-secondary">{label}</dt>
                  <dd className={`text-right tabular-nums ${value ? 'font-medium text-text-primary' : 'text-text-secondary'}`}>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {/* Action panel */}
          {mode && (
            <div
              className={`space-y-3 rounded-xl border p-3.5 ${
                mode === 'reject' ? 'border-error/30 bg-error-soft' : 'border-success/30 bg-success-soft'
              }`}
            >
              <p className="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                {mode === 'reject' ? <XCircle className="h-4 w-4 text-error" aria-hidden /> : mode === 'issue' ? <Send className="h-4 w-4 text-success" aria-hidden /> : <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />}
                {mode === 'reject' ? 'Reject this request' : mode === 'approve' ? 'Approve quantities above' : 'Issue quantities above'}
              </p>
              <CommonInput
                label={mode === 'reject' ? 'Rejection reason' : mode === 'issue' ? 'Issue notes' : 'Review notes'}
                required={mode === 'reject'}
                multiline
                rows={3}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value)
                  if (notesError) setNotesError('')
                }}
                error={notesError}
                placeholder={mode === 'reject' ? 'e.g. Balance not yet zero for this item' : 'Optional'}
              />
            </div>
          )}
        </div>
      )}
    </CommonDrawer>
  )
}
