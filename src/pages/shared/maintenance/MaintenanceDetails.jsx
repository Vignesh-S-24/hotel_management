import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  CircleCheck,
  CircleDot,
  CirclePlay,
  ClipboardList,
  Copy,
  FileText,
  MapPin,
  MessageSquare,
  Paperclip,
  Pencil,
  RotateCcw,
  Send,
  TriangleAlert,
  UserCheck,
  UserRound,
  Wrench,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import CommonInput from '../../../components/common/CommonInput'
import { Skeleton } from '../../../components/common/CommonLoader'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import {
  useAddMaintenanceComment,
  useMaintenance,
  useStartMaintenance,
  useUpdateMaintenance,
} from '../../../hooks/maintenance/useMaintenanceHooks'
import { useAuth } from '../../../context/AuthContext'
import { useUsers } from '../../../hooks/users/useUsersHooks'
import { extractItem, extractList, getId } from '../../../utils/apiData'
import { ROLES } from '../../../utils/constants'
import { formatStatusLabel } from '../../../utils/formatStatus'
import MaintenanceActionModal from './MaintenanceActionModal'
import {
  CATEGORY_OPTIONS,
  EVENT_TITLES,
  PRIORITY_OPTIONS,
  STEPS,
  canAssign,
  canComplete,
  canReview,
  canStart,
  categoryLabel,
  fmtDateTime,
  fmtDuration,
  initials,
  meaningfulNote,
  peopleOf,
  placeLabel,
  priorityTone,
  statusTone,
  stepIndex,
} from './maintenanceUtils'

/* ---------- small pieces ---------- */

const EVENT_STYLE = {
  pending: { icon: ClipboardList, cls: 'bg-warning-soft text-warning' },
  assigned: { icon: UserCheck, cls: 'bg-info-soft text-info' },
  in_progress: { icon: CirclePlay, cls: 'bg-primary-soft text-primary' },
  completed: { icon: CircleCheck, cls: 'bg-violet-soft text-violet' },
  verified: { icon: BadgeCheck, cls: 'bg-success-soft text-success' },
  reopened: { icon: RotateCcw, cls: 'bg-error-soft text-error' },
}
const eventStyle = (s) => EVENT_STYLE[s] || { icon: CircleDot, cls: 'bg-surface-muted text-text-secondary' }

function SectionTitle({ icon: Icon, children, right }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
        <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
        {children}
      </h3>
      {right}
    </div>
  )
}

function Avatar({ person, size = 'h-8 w-8' }) {
  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
        person ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-text-secondary'
      }`}
    >
      {person ? initials(person.name) : <UserRound className="h-3.5 w-3.5" aria-hidden />}
    </span>
  )
}

function PersonRow({ label, person, empty }) {
  return (
    <div className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0">
      <Avatar person={person} />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
        <p className={`truncate text-sm font-semibold ${person ? 'text-text-primary' : 'text-text-secondary'}`}>
          {person?.name || empty}
        </p>
      </div>
      {person && (person.employeeId || person.role) && (
        <span className="shrink-0 text-right text-[11px] leading-4 text-text-secondary">
          {person.role && <span className="block">{formatStatusLabel(person.role)}</span>}
          {person.employeeId && <span className="block tabular-nums">ID {person.employeeId}</span>}
        </span>
      )}
    </div>
  )
}

function Stepper({ status }) {
  const current = stepIndex(status)
  const last = STEPS.length - 1
  return (
    <ol className="flex items-center">
      {STEPS.map((step, i) => {
        const done = i < current || (i === current && i === last)
        const active = i === current && !done
        return (
          <li key={step.key} className={`flex items-center ${i < last ? 'flex-1' : ''}`}>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ring-inset ${
                  done
                    ? 'bg-success text-white ring-success'
                    : active
                      ? 'bg-primary text-white ring-primary'
                      : 'bg-surface-muted text-text-secondary ring-border'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
              <span
                className={`whitespace-nowrap text-[10px] font-medium ${done || active ? 'text-text-primary' : 'text-text-secondary'}`}
              >
                {step.label}
              </span>
            </div>
            {i < last && <span className={`mx-1.5 mb-4 h-0.5 flex-1 rounded-full ${i < current ? 'bg-success' : 'bg-border'}`} />}
          </li>
        )
      })}
    </ol>
  )
}

function CopyText({ value }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="inline-flex items-center gap-1 rounded px-1 font-mono text-xs tracking-wide text-text-secondary hover:bg-surface-muted hover:text-text-primary"
      title="Copy ticket number"
    >
      {value}
      {copied ? <Check className="h-3 w-3 text-success" aria-hidden /> : <Copy className="h-3 w-3" aria-hidden />}
    </button>
  )
}

/* ---------- body ---------- */

function TicketBody({ ticket, resolve, onComment, commentPending }) {
  const [comment, setComment] = useState('')
  const history = useMemo(
    () =>
      Array.isArray(ticket.history)
        ? [...ticket.history].sort((a, b) => Date.parse(b.changedAt || 0) - Date.parse(a.changedAt || 0))
        : [],
    [ticket.history],
  )
  const comments = Array.isArray(ticket.comments) ? ticket.comments : []
  const attachments = Array.isArray(ticket.attachments) ? ticket.attachments : []
  const end = ticket.verifiedAt || ticket.completedAt
  const age = Date.parse(end || new Date().toISOString()) - Date.parse(ticket.createdAt)
  const latestReopen = history.find((h) => h.toStatus === 'reopened')

  const submitComment = async (e) => {
    e.preventDefault()
    if (!comment.trim()) return
    if (await onComment(comment.trim())) setComment('')
  }

  return (
    <div className="space-y-5 text-xs">
      {/* Summary */}
      <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-1.5">
          <CommonBadge tone={statusTone(ticket.status)} dot>
            {formatStatusLabel(ticket.status)}
          </CommonBadge>
          <CommonBadge tone={priorityTone(ticket.priority)}>{formatStatusLabel(ticket.priority)} priority</CommonBadge>
          <CommonBadge tone="primary">
            <Wrench className="h-3 w-3" aria-hidden />
            {categoryLabel(ticket.category)}
          </CommonBadge>
          {ticket.reopenedCount > 0 && (
            <CommonBadge tone="error">
              Reopened {ticket.reopenedCount}×
            </CommonBadge>
          )}
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-text-secondary">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {placeLabel(ticket)}
          </span>
        </div>

        <div className="flex gap-2">
          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-text-primary">
            {ticket.description || <span className="text-text-secondary">No description provided.</span>}
          </p>
        </div>

        <Stepper status={ticket.status} />
      </div>

      {ticket.status === 'reopened' && (
        <div className="flex gap-2.5 rounded-xl border border-error/30 bg-error-soft p-3">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden />
          <div className="min-w-0">
            <p className="font-semibold text-error">Reopened — work needs to be redone</p>
            <p className="mt-0.5 text-text-primary">{meaningfulNote(latestReopen?.note) || 'No reason was given.'}</p>
            {latestReopen && (
              <p className="mt-1 text-[10px] text-text-secondary">
                {resolve(latestReopen.changedBy)?.name || 'Supervisor'} · {fmtDateTime(latestReopen.changedAt)}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-5">
        {/* Main column */}
        <div className="space-y-5 md:col-span-3">
          <section>
            <SectionTitle icon={Activity} right={<span className="text-[11px] text-text-secondary">{history.length} events</span>}>
              Activity
            </SectionTitle>
            {history.length === 0 ? (
              <p className="rounded-xl bg-surface-muted px-3 py-5 text-center text-text-secondary">No activity recorded yet.</p>
            ) : (
              <ol className="relative space-y-3 pl-9 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-border">
                {history.map((h, i) => {
                  const st = eventStyle(h.toStatus)
                  const Icon = st.icon
                  const actor = resolve(h.changedBy)
                  const note = meaningfulNote(h.note)
                  return (
                    <li key={`${h.changedAt}-${i}`} className="relative">
                      <span className={`absolute -left-9 top-2 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-surface ${st.cls}`}>
                        <Icon className="h-3.5 w-3.5" aria-hidden />
                      </span>
                      <div className="rounded-xl border border-border bg-surface px-3 py-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-text-primary">
                              {EVENT_TITLES[h.toStatus] || formatStatusLabel(h.toStatus)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-text-secondary">
                              {actor?.name ? (
                                <>
                                  by <span className="font-medium text-text-primary">{actor.name}</span>
                                  {actor.employeeId ? ` · ${actor.employeeId}` : ''}
                                </>
                              ) : (
                                'System'
                              )}
                            </p>
                          </div>
                          <p className="shrink-0 text-[11px] tabular-nums text-text-secondary">{fmtDateTime(h.changedAt) || '—'}</p>
                        </div>
                        {h.fromStatus && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <CommonBadge tone={statusTone(h.fromStatus)}>{formatStatusLabel(h.fromStatus)}</CommonBadge>
                            <ArrowRight className="h-3 w-3 text-text-secondary" aria-hidden />
                            <CommonBadge tone={statusTone(h.toStatus)}>{formatStatusLabel(h.toStatus)}</CommonBadge>
                          </div>
                        )}
                        {note && (
                          <p
                            className={`mt-2 rounded-lg border-l-2 px-2.5 py-1.5 text-text-primary ${
                              h.toStatus === 'reopened' ? 'border-error bg-error-soft' : 'border-border bg-surface-muted'
                            }`}
                          >
                            {note}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          <section>
            <SectionTitle icon={MessageSquare} right={<span className="text-[11px] text-text-secondary">{comments.length}</span>}>
              Comments
            </SectionTitle>
            <div className="space-y-2">
              {comments.length === 0 ? (
                <p className="rounded-xl bg-surface-muted px-3 py-4 text-center text-text-secondary">
                  No comments yet. Start the conversation below.
                </p>
              ) : (
                comments.map((c, idx) => {
                  const author = resolve(c.author || c.user || c.createdBy || c.commentedBy)
                  return (
                    <div key={getId(c) || idx} className="flex gap-2.5">
                      <Avatar person={author} size="h-7 w-7" />
                      <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-surface-muted px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-text-primary">{author?.name || 'Staff'}</span>
                          <span className="text-[10px] tabular-nums text-text-secondary">{fmtDateTime(c.createdAt) || ''}</span>
                        </div>
                        <p className="mt-0.5 whitespace-pre-line break-words text-text-primary">{c.message || c.text}</p>
                      </div>
                    </div>
                  )
                })
              )}
              <form onSubmit={submitComment} className="flex items-end gap-2 pt-1">
                <CommonInput
                  className="flex-1"
                  placeholder="Write a comment…"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  aria-label="Add a comment"
                />
                <CommonButton type="submit" icon={Send} disabled={!comment.trim()} loading={commentPending}>
                  Post
                </CommonButton>
              </form>
            </div>
          </section>
        </div>

        {/* Side column */}
        <div className="space-y-5 md:col-span-2">
          <section className="rounded-xl border border-border bg-surface p-3.5">
            <SectionTitle icon={UserRound}>People</SectionTitle>
            <div className="divide-y divide-border">
              <PersonRow label="Reported by" person={resolve(ticket.reportedBy)} empty="Unknown" />
              <PersonRow label="Assigned to" person={resolve(ticket.assignedTo)} empty="Not assigned yet" />
              <PersonRow label="Verified by" person={resolve(ticket.verifiedBy)} empty="Not verified yet" />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface p-3.5">
            <SectionTitle icon={CalendarClock}>Timeline</SectionTitle>
            <dl className="divide-y divide-border">
              {[
                ['Reported', ticket.createdAt],
                ['Completed', ticket.completedAt],
                ['Verified', ticket.verifiedAt],
                ['Last updated', ticket.updatedAt],
              ].map(([label, v]) => (
                <div key={label} className="flex items-center justify-between gap-3 py-2 first:pt-0">
                  <dt className="text-text-secondary">{label}</dt>
                  <dd className={`text-right tabular-nums ${v ? 'font-medium text-text-primary' : 'text-text-secondary'}`}>
                    {fmtDateTime(v) || '—'}
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 pt-2">
                <dt className="text-text-secondary">{end ? 'Resolved in' : 'Open for'}</dt>
                <dd className="font-semibold tabular-nums text-text-primary">{fmtDuration(age)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-surface p-3.5">
            <SectionTitle icon={Paperclip} right={<span className="text-[11px] text-text-secondary">{attachments.length}</span>}>
              Attachments
            </SectionTitle>
            {attachments.length === 0 ? (
              <p className="text-text-secondary">No photos or files attached.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {attachments.map((a, idx) => {
                  const url = typeof a === 'string' ? a : a.url
                  const name = (typeof a === 'object' && a.filename) || url?.split('/').pop() || 'File'
                  const isImage = (typeof a === 'object' && a.mimeType?.startsWith('image/')) || /\.(png|jpe?g|gif|webp)$/i.test(url || '')
                  return (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      title={name}
                      className="block overflow-hidden rounded-lg border border-border hover:opacity-90"
                    >
                      {isImage ? (
                        <img src={url} alt={name} className="aspect-square w-full object-cover" />
                      ) : (
                        <span className="flex aspect-square flex-col items-center justify-center gap-1 p-1.5 text-center text-[10px] text-primary">
                          <Paperclip className="h-4 w-4" aria-hidden />
                          <span className="line-clamp-2 break-all">{name}</span>
                        </span>
                      )}
                    </a>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

/* ---------- skeleton ---------- */

function TicketSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading maintenance ticket">
      <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="ml-auto h-3.5 w-28" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="flex items-center">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`flex items-center ${i < 4 ? 'flex-1' : ''}`}>
              <div className="flex flex-col items-center gap-1">
                <Skeleton className="h-7 w-7 rounded-full" />
                <Skeleton className="h-2.5 w-12" />
              </div>
              {i < 4 && <Skeleton className="mx-1.5 mb-4 h-0.5 flex-1" />}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-5">
        <div className="space-y-5 md:col-span-3">
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-20" />
            <ol className="relative space-y-3 pl-9 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-border">
              {[0, 1].map((i) => (
                <li key={i} className="relative">
                  <Skeleton className="absolute -left-9 top-2 h-7 w-7 rounded-full" />
                  <div className="space-y-2 rounded-xl border border-border bg-surface px-3 py-2.5">
                    <div className="flex justify-between gap-3">
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-3 w-28" />
                    </div>
                    {i === 0 && (
                      <div className="flex items-center gap-1.5">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-3 w-3" />
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <div className="flex gap-2">
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="h-10 w-20 rounded-lg" />
            </div>
          </div>
        </div>

        <div className="space-y-5 md:col-span-2">
          <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5">
            <Skeleton className="h-4 w-16" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-2.5 w-16" />
                  <Skeleton className="h-3.5 w-24" />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5">
            <Skeleton className="h-4 w-20" />
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-28" />
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- modal ---------- */

export default function MaintenanceDetails({ ticketId, onClose }) {
  const { user } = useAuth()
  const isManager = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR
  const query = useMaintenance(ticketId)
  const { data: usersRes } = useUsers(undefined, { enabled: Boolean(ticketId) && isManager })

  const startMutation = useStartMaintenance()
  const updateMutation = useUpdateMaintenance()
  const commentMutation = useAddMaintenanceComment()

  const [action, setAction] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ title: '', description: '', category: '', priority: 'medium', location: '' })

  const ticket = useMemo(() => {
    const raw = extractItem(query.data, 'ticket', 'maintenance')
    return raw && getId(raw) ? raw : null
  }, [query.data])
  const staff = useMemo(() => extractList(usersRes, 'users'), [usersRes])
  const people = useMemo(() => peopleOf(ticket, staff), [ticket, staff])
  const resolve = (ref) => (!ref ? null : typeof ref === 'object' ? ref : people[ref] || null)

  if (!ticketId) return null

  const handleStart = async () => {
    try {
      await startMutation.mutateAsync({ id: ticketId })
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleComment = async (message) => {
    try {
      await commentMutation.mutateAsync({ id: ticketId, data: { message } })
      return true
    } catch {
      return false
    }
  }

  const openEdit = () => {
    setEditForm({
      title: ticket.title || '',
      description: ticket.description || '',
      category: String(ticket.category || '').toLowerCase(),
      priority: ticket.priority || 'medium',
      location: ticket.location || '',
    })
    setEditOpen(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editForm.title.trim() || !editForm.description.trim()) return
    try {
      await updateMutation.mutateAsync({
        id: ticketId,
        data: {
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          category: editForm.category,
          priority: editForm.priority,
          ...(!ticket.room && editForm.location.trim() ? { location: editForm.location.trim() } : {}),
        },
      })
      setEditOpen(false)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const categoryOptions =
    ticket && ticket.category && !CATEGORY_OPTIONS.some((o) => o.value === String(ticket.category).toLowerCase())
      ? [...CATEGORY_OPTIONS, { value: String(ticket.category).toLowerCase(), label: categoryLabel(ticket.category) }]
      : CATEGORY_OPTIONS

  const footer = ticket ? (
    <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
      <CommonButton variant="outline" icon={Pencil} onClick={openEdit}>
        Edit
      </CommonButton>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {isManager && canAssign(ticket) && (
          <CommonButton variant="outline" icon={UserCheck} onClick={() => setAction('assign')}>
            {ticket.assignedTo ? 'Reassign' : 'Assign'}
          </CommonButton>
        )}
        {canStart(ticket) && (
          <CommonButton icon={CirclePlay} loading={startMutation.isPending} onClick={handleStart}>
            Start work
          </CommonButton>
        )}
        {canComplete(ticket) && (
          <CommonButton variant="success" icon={CircleCheck} onClick={() => setAction('complete')}>
            Mark completed
          </CommonButton>
        )}
        {isManager && canReview(ticket) && (
          <>
            <CommonButton
              variant="outline"
              icon={RotateCcw}
              className="text-error hover:border-error/40 hover:bg-error-soft"
              onClick={() => setAction('reopen')}
            >
              Reopen
            </CommonButton>
            <CommonButton variant="success" icon={BadgeCheck} onClick={() => setAction('verify')}>
              Verify
            </CommonButton>
          </>
        )}
      </div>
    </div>
  ) : null

  return (
    <>
      <CommonModal
        open
        onClose={onClose}
        size="xl"
        title={ticket?.title || 'Maintenance ticket'}
        description={ticket?.ticketNumber ? <CopyText value={ticket.ticketNumber} /> : 'Loading ticket details'}
        footer={footer}
      >
        {query.isError ? (
          <CommonEmptyState
            variant="error"
            compact
            title="Couldn't load this ticket"
            action={
              <CommonButton variant="secondary" onClick={() => query.refetch()}>
                Retry
              </CommonButton>
            }
          />
        ) : query.isLoading || !ticket ? (
          <TicketSkeleton />
        ) : (
          <TicketBody ticket={ticket} resolve={resolve} onComment={handleComment} commentPending={commentMutation.isPending} />
        )}
      </CommonModal>

      <MaintenanceActionModal mode={action} ticket={ticket} staff={staff} onClose={() => setAction(null)} />

      <CommonModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit ticket"
        description={ticket?.ticketNumber}
        footer={
          <>
            <CommonButton variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </CommonButton>
            <CommonButton type="submit" form="maintenance-edit-form" loading={updateMutation.isPending}>
              Save changes
            </CommonButton>
          </>
        }
      >
        <form id="maintenance-edit-form" onSubmit={handleUpdate} className="space-y-4">
          <CommonInput
            label="Title"
            required
            value={editForm.title}
            onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
          />
          <CommonInput
            label="Description"
            required
            multiline
            rows={3}
            value={editForm.description}
            onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CommonSelect
              label="Category"
              value={editForm.category}
              onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
              options={categoryOptions}
            />
            <CommonSelect
              label="Priority"
              value={editForm.priority}
              onChange={(e) => setEditForm((p) => ({ ...p, priority: e.target.value }))}
              options={PRIORITY_OPTIONS}
            />
          </div>
          {ticket && !ticket.room && (
            <CommonInput
              label="Location"
              value={editForm.location}
              onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g. Lobby, Terrace"
            />
          )}
        </form>
      </CommonModal>
    </>
  )
}
