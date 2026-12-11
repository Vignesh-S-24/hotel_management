import { useEffect, useMemo, useState } from 'react'
import { Check, CheckCircle2, Clock, ListChecks, Sparkles, Timer, User, X, XCircle } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useCleaningHistory } from '../../../hooks/cleaning/useCleaningHooks'
import { useRoom } from '../../../hooks/rooms/useRoomsHooks'
import { extractItem, getId } from '../../../utils/apiData'
import { formatStatusLabel } from '../../../utils/formatStatus'
import {
  cleaningTypeLabel,
  formatDuration,
  readHistoryList,
  sessionDurationSeconds,
} from '../../hk/cleaningUtils'
import { INSPECTION_ITEMS, REJECTION_REASONS, timeAgo } from '../verificationUtils'

const freshChecks = () => Object.fromEntries(INSPECTION_ITEMS.map((item) => [item, { passed: true, remarks: '' }]))

const STATUS_TONES = { inspection_pending: 'violet', verification_pending: 'violet', cleaning_completed: 'info', re_cleaning_required: 'error', available: 'success', ready: 'success' }

/**
 * Inspect a room and send POST /room-verification/{roomId}/verify
 * with { result, checklist: [{ item, passed, remarks }], comments }.
 * The `room` prop is only used for its id: room facts come from GET /rooms/:id and the
 * housekeeper's work from GET /cleaning/history?roomId=.
 */
export default function VerifyRoomDrawer({ open, room: selected, onClose, onSubmit, submitting }) {
  const roomId = getId(selected)
  const roomQuery = useRoom(open ? roomId : null)
  const room = useMemo(() => {
    const raw = extractItem(roomQuery.data, 'room')
    return raw && getId(raw) ? raw : null
  }, [roomQuery.data])

  const [checks, setChecks] = useState(freshChecks)
  const [comments, setComments] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setChecks(freshChecks())
      setComments('')
      setError('')
    }
  }, [open, roomId])

  // The housekeeper's latest finished session for this room.
  const { data: sessionsRes, isLoading: sessionLoading } = useCleaningHistory(
    { roomId, status: 'completed', limit: 1 },
    { enabled: Boolean(open && roomId) },
  )
  const session = readHistoryList(sessionsRes)[0] || null
  const sessionItems = session?.checklist?.items || []
  const missedTasks = sessionItems.filter((i) => !i.completed)
  const sessionSecs = session ? sessionDurationSeconds(session) : null

  const failed = INSPECTION_ITEMS.filter((item) => !checks[item].passed)
  const rejecting = failed.length > 0

  const setCheck = (item, patch) => setChecks((prev) => ({ ...prev, [item]: { ...prev[item], ...patch } }))

  const addReason = (reason) => {
    setError('')
    setComments((prev) => (prev.toLowerCase().includes(reason.toLowerCase()) ? prev : prev ? `${prev}, ${reason}` : reason))
  }

  const submit = () => {
    const comment = comments.trim()
    if (rejecting && !comment && failed.every((item) => !checks[item].remarks.trim())) {
      setError('Tell the housekeeper what needs fixing: add a comment or a remark on a failed item.')
      return
    }
    onSubmit({
      result: rejecting ? 'rejected' : 'approved',
      checklist: INSPECTION_ITEMS.map((item) => ({
        item,
        passed: checks[item].passed,
        ...(checks[item].remarks.trim() ? { remarks: checks[item].remarks.trim() } : {}),
      })),
      ...(comment ? { comments: comment } : {}),
    })
  }

  return (
    <CommonDrawer
      open={Boolean(open && roomId)}
      onClose={onClose}
      width="sm:max-w-lg"
      title={room ? `Inspect Room ${room.roomNumber}` : 'Inspect room'}
      description={
        room
          ? [room.roomType, room.floor !== undefined && room.floor !== null ? `Floor ${room.floor}` : null].filter(Boolean).join(' · ')
          : 'Loading room…'
      }
      footer={
        <div className="flex w-full items-center gap-2">
          <CommonButton variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </CommonButton>
          <CommonButton
            variant={rejecting ? 'danger' : 'success'}
            icon={rejecting ? XCircle : CheckCircle2}
            onClick={submit}
            loading={submitting}
            disabled={!room}
            className="flex-1"
          >
            {rejecting ? `Reject · send back for re-clean` : 'Approve · mark room Ready'}
          </CommonButton>
        </div>
      }
    >
      <div className="space-y-5 text-sm">
        {/* Housekeeper report — GET /rooms/:id + latest completed cleaning session */}
        {roomQuery.isError ? (
          <div className="rounded-xl border border-border">
            <CommonEmptyState
              variant="error"
              compact
              title="Couldn't load this room"
              action={
                <CommonButton variant="secondary" onClick={() => roomQuery.refetch()}>
                  Retry
                </CommonButton>
              }
            />
          </div>
        ) : roomQuery.isLoading || !room ? (
          <ReportSkeleton />
        ) : (
          <section className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-soft text-primary">
                <span className="text-[8px] font-semibold uppercase tracking-wider">Room</span>
                <span className="text-sm font-bold leading-tight tabular-nums">{room.roomNumber}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Housekeeper report</p>
                <p className="mt-0.5 truncate text-sm font-semibold capitalize text-text-primary">{room.roomType || 'Room'}</p>
              </div>
              <CommonBadge tone={STATUS_TONES[room.status] || 'neutral'} dot>
                {formatStatusLabel(room.status)}
              </CommonBadge>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Info icon={User} label="Cleaned by" value={session?.housekeeper?.name || room.assignedHousekeeper?.name || '—'} />
              <Info
                icon={Clock}
                label="Finished"
                value={session?.endedAt || room.lastCleanedAt ? timeAgo(session?.endedAt || room.lastCleanedAt) : '—'}
              />
              {sessionLoading ? (
                <>
                  <Skeleton className="h-12 rounded-lg" />
                  <Skeleton className="h-12 rounded-lg" />
                </>
              ) : (
                <>
                  <Info icon={Timer} label="Time taken" value={session && sessionSecs !== null ? formatDuration(sessionSecs) : '—'} />
                  <Info
                    icon={session && sessionItems.length ? ListChecks : Sparkles}
                    label={session && sessionItems.length ? 'Checklist' : 'Cleaning type'}
                    value={
                      session && sessionItems.length
                        ? `${sessionItems.length - missedTasks.length}/${sessionItems.length} done`
                        : cleaningTypeLabel(session?.cleaningType || room.cleaningType) || '—'
                    }
                  />
                </>
              )}
            </div>

            {!sessionLoading && !session && (
              <p className="rounded-lg bg-surface-muted px-2.5 py-1.5 text-xs text-text-secondary">
                No completed cleaning session found for this room.
              </p>
            )}
            {missedTasks.length > 0 && (
              <p className="rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs text-warning">
                Not ticked: {missedTasks.map((t) => t.label || t.code).join(', ')}
              </p>
            )}
            {(session?.notes || room.notes) && (
              <p className="rounded-lg border-l-2 border-primary bg-surface-muted px-2.5 py-1.5 text-xs text-text-primary">
                {session?.notes || room.notes}
              </p>
            )}
          </section>
        )}

        {/* Inspection checklist */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Your inspection</h3>
            <span className={`text-xs font-medium ${rejecting ? 'text-error' : 'text-success'}`}>
              {rejecting ? `${failed.length} failed` : 'All passed'}
            </span>
          </div>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {INSPECTION_ITEMS.map((item) => {
              const { passed, remarks } = checks[item]
              return (
                <li key={item} className={`px-3 py-2 ${passed ? '' : 'bg-error-soft/40'}`}>
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-[13px] font-medium text-text-primary">{item}</span>
                    <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="radiogroup" aria-label={item}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={passed}
                        onClick={() => setCheck(item, { passed: true })}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                          passed ? 'bg-success text-white' : 'text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> Pass
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={!passed}
                        onClick={() => {
                          setError('')
                          setCheck(item, { passed: false })
                        }}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                          !passed ? 'bg-error text-white' : 'text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> Fail
                      </button>
                    </div>
                  </div>
                  {!passed && (
                    <input
                      value={remarks}
                      onChange={(e) => setCheck(item, { remarks: e.target.value })}
                      placeholder="What's wrong? e.g. stain on pillow cover"
                      className="field-control mt-2 py-1.5 text-[13px]"
                    />
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        {/* Comments */}
        <section>
          <label htmlFor="verify-comments" className="mb-1.5 block text-sm font-medium text-text-primary">
            Comments {rejecting ? <span className="text-error">(tell the housekeeper what to fix)</span> : '(optional)'}
          </label>
          {rejecting && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {REJECTION_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => addReason(r)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-text-secondary hover:border-error/50 hover:text-error"
                >
                  + {r}
                </button>
              ))}
            </div>
          )}
          <textarea
            id="verify-comments"
            rows={3}
            value={comments}
            onChange={(e) => {
              setError('')
              setComments(e.target.value)
            }}
            placeholder={rejecting ? 'e.g. Bathroom mirror has water marks' : 'e.g. Room looks great'}
            className="field-control text-[13px]"
            aria-invalid={error ? 'true' : undefined}
          />
          {error && (
            <p role="alert" className="mt-1 text-xs text-error">
              {error}
            </p>
          )}
        </section>
      </div>
    </CommonDrawer>
  )
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-surface-muted px-2.5 py-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</div>
        <div className="truncate text-[13px] font-medium text-text-primary">{value}</div>
      </div>
    </div>
  )
}

function ReportSkeleton() {
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card" role="status" aria-label="Loading room">
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 rounded-lg" />
        ))}
      </div>
    </section>
  )
}
