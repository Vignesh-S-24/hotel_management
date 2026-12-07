import { useEffect, useState } from 'react'
import { Check, CheckCircle2, Clock, ListChecks, User, X, XCircle } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useCleaningHistory } from '../../../hooks/cleaning/useCleaningHooks'
import {
  cleaningTypeLabel,
  formatDuration,
  readHistoryList,
  sessionDurationSeconds,
} from '../../hk/cleaningUtils'
import { INSPECTION_ITEMS, REJECTION_REASONS, timeAgo } from '../verificationUtils'

const freshChecks = () => Object.fromEntries(INSPECTION_ITEMS.map((item) => [item, { passed: true, remarks: '' }]))

/**
 * Inspect a room and send POST /room-verification/{roomId}/verify
 * with { result, checklist: [{ item, passed, remarks }], comments }.
 */
export default function VerifyRoomDrawer({ open, room, onClose, onSubmit, submitting }) {
  const [checks, setChecks] = useState(freshChecks)
  const [comments, setComments] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setChecks(freshChecks())
      setComments('')
      setError('')
    }
  }, [open, room?.id])

  // The housekeeper's latest finished session for this room.
  const { data: sessionsRes, isLoading: sessionLoading } = useCleaningHistory(
    { roomId: room?.id, status: 'completed', limit: 1 },
    { enabled: Boolean(open && room?.id) },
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
      open={Boolean(open && room)}
      onClose={onClose}
      width="sm:max-w-lg"
      title={`Inspect Room ${room?.number ?? ''}`}
      description={[room?.type, room?.floor !== undefined ? `Floor ${room.floor}` : null].filter(Boolean).join(' · ')}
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
            className="flex-1"
          >
            {rejecting ? `Reject · send back for re-clean` : 'Approve · mark room Ready'}
          </CommonButton>
        </div>
      }
    >
      <div className="space-y-5 text-sm">
        {/* Housekeeper summary */}
        <section className="rounded-xl border border-border bg-surface-muted/50 p-3">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">Housekeeper report</h3>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            <Info icon={User} label="Cleaned by" value={room?.assignedHousekeeper?.name || '—'} />
            <Info icon={Clock} label="Finished" value={room?.lastCleanedAt ? timeAgo(room.lastCleanedAt) : '—'} />
            {sessionLoading ? (
              <Skeleton className="col-span-2 h-8" />
            ) : session ? (
              <>
                <Info
                  icon={Clock}
                  label="Time taken"
                  value={sessionSecs !== null ? formatDuration(sessionSecs) : '—'}
                />
                <Info
                  icon={ListChecks}
                  label="Tasks"
                  value={
                    sessionItems.length
                      ? `${sessionItems.length - missedTasks.length}/${sessionItems.length} done`
                      : cleaningTypeLabel(session.cleaningType) || '—'
                  }
                />
              </>
            ) : null}
          </div>
          {missedTasks.length > 0 && (
            <p className="mt-2 rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs text-warning">
              Not ticked: {missedTasks.map((t) => t.label || t.code).join(', ')}
            </p>
          )}
          {(session?.notes || room?.notes) && (
            <p className="mt-2 rounded-lg bg-surface px-2.5 py-1.5 text-xs italic text-text-secondary">
              “{session?.notes || room?.notes}”
            </p>
          )}
        </section>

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
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
      <div className="min-w-0">
        <div className="text-[11px] text-text-secondary">{label}</div>
        <div className="truncate text-[13px] font-medium text-text-primary">{value}</div>
      </div>
    </div>
  )
}
