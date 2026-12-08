import { useEffect, useState } from 'react'
import { CheckCircle2, PackageCheck, XCircle } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonInput from '../../../components/common/CommonInput'
import { Skeleton } from '../../../components/common/CommonLoader'
import {
  useApproveStockRequest,
  useIssueStockRequest,
  useRejectStockRequest,
  useStockRequest,
} from '../../../hooks/stock/useStockHooks'
import { extractItem, getId } from '../../../utils/apiData'
import { formatDateTime } from '../../../utils/formatDate'
import { STOCK_REQUEST_STATUS_TONE, normalizeStockRequest } from './stockUtils'

/**
 * GET /stock/requests/:id with reviewer actions:
 *   pending  → approve { reviewNotes, approvedItems[] } / reject { reviewNotes }
 *   approved → issue   { items: [{ stockItemId, issueQuantity }], notes }
 */
export default function StockRequestDetailsDrawer({ request, onClose, canReview = false }) {
  const requestId = getId(request)
  const { data: reqRes, isLoading } = useStockRequest(requestId)
  const approveMutation = useApproveStockRequest()
  const rejectMutation = useRejectStockRequest()
  const issueMutation = useIssueStockRequest()

  const [mode, setMode] = useState(null) // 'approve' | 'reject' | 'issue'
  const [notes, setNotes] = useState('')
  const [quantities, setQuantities] = useState({})
  const [notesError, setNotesError] = useState('')

  const detail = normalizeStockRequest(extractItem(reqRes, 'request', 'stockRequest') || request)

  useEffect(() => {
    setMode(null)
    setNotes('')
    setNotesError('')
    setQuantities({})
  }, [requestId])

  if (!request || !detail) return null

  const openMode = (next) => {
    setMode(next)
    setNotes('')
    setNotesError('')
    setQuantities(
      Object.fromEntries(
        detail.items.map((l) => [
          l.stockItemId,
          next === 'issue' ? l.approvedQuantity ?? l.requestedQuantity : l.requestedQuantity,
        ]),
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
  const qtyLabel = mode === 'issue' ? 'Issue Qty' : 'Approved Qty'

  const footer = (() => {
    if (mode) {
      return (
        <>
          <CommonButton variant="secondary" onClick={() => setMode(null)}>
            Back
          </CommonButton>
          <CommonButton
            variant={mode === 'reject' ? 'danger' : 'success'}
            loading={submitting}
            onClick={handleSubmit}
          >
            {mode === 'reject' ? 'Confirm Reject' : mode === 'approve' ? 'Confirm Approve' : 'Confirm Issue'}
          </CommonButton>
        </>
      )
    }
    return (
      <>
        {canReview && detail.status === 'pending' && (
          <>
            <CommonButton variant="danger" icon={XCircle} onClick={() => openMode('reject')}>
              Reject
            </CommonButton>
            <CommonButton variant="success" icon={CheckCircle2} onClick={() => openMode('approve')}>
              Approve
            </CommonButton>
          </>
        )}
        {canReview && detail.status === 'approved' && (
          <CommonButton variant="primary" icon={PackageCheck} onClick={() => openMode('issue')}>
            Issue Stock
          </CommonButton>
        )}
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      </>
    )
  })()

  return (
    <CommonDrawer
      open={Boolean(request)}
      onClose={onClose}
      title="Stock Request"
      description={`Requested by ${detail.requestedByName} · ${detail.requestDate ? formatDateTime(detail.requestDate) : '—'}`}
      width="sm:max-w-lg"
      footer={footer}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <CommonBadge tone={STOCK_REQUEST_STATUS_TONE[detail.status] || 'neutral'} dot>
              {detail.status.toUpperCase()}
            </CommonBadge>
            {detail.reviewedByName && (
              <span className="text-text-secondary">Reviewed by {detail.reviewedByName}</span>
            )}
          </div>

          <ul className="divide-y divide-border rounded-xl border border-border">
            {detail.items.map((l) => (
              <li key={l.stockItemId || l.itemName} className="flex items-center justify-between gap-3 p-2.5">
                <div>
                  <span className="font-bold text-text-primary">{l.itemName}</span>
                  <p className="text-[10px] text-text-secondary mt-0.5">
                    Requested {l.requestedQuantity} · Approved {l.approvedQuantity ?? '—'} · Issued {l.issuedQuantity ?? '—'} {l.unit}
                  </p>
                </div>
                {mode && mode !== 'reject' && (
                  <div className="w-24">
                    <CommonInput
                      label={qtyLabel}
                      type="number"
                      min="0"
                      value={quantities[l.stockItemId] ?? ''}
                      onChange={(e) => setQty(l.stockItemId, e.target.value)}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>

          {detail.notes && (
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide">Request Notes</span>
              <p className="text-text-secondary italic">{detail.notes}</p>
            </div>
          )}

          {detail.reviewNotes && (
            <div className="p-3 rounded-xl border border-border bg-surface-muted space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide">Review Notes</span>
              <p className="text-text-secondary italic">{detail.reviewNotes}</p>
            </div>
          )}

          {mode && (
            <CommonInput
              label={mode === 'reject' ? 'Rejection Reason' : mode === 'issue' ? 'Issue Notes' : 'Review Notes'}
              required={mode === 'reject'}
              multiline
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value)
                if (notesError) setNotesError('')
              }}
              error={notesError}
              placeholder={mode === 'reject' ? 'e.g. Balance not yet zero for this item' : 'Optional notes'}
            />
          )}
        </div>
      )}
    </CommonDrawer>
  )
}
