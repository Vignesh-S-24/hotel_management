import { useMemo } from 'react'
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CirclePlay,
  CircleDot,
  CircleX,
  FileText,
  MapPin,
  RotateCcw,
  Send,
  TriangleAlert,
  UserPlus,
} from 'lucide-react'
import CommonBadge from '../../components/common/CommonBadge'
import { Skeleton } from '../../components/common/CommonLoader'
import { getId } from '../../utils/apiData'
import { formatStatusLabel } from '../../utils/formatStatus'

/* ---------- helpers ---------- */

const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

const fmtDuration = (ms) => {
  if (ms == null || Number.isNaN(ms)) return '—'
  const s = Math.max(0, Math.round(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${m}m`
  if (m) return sec ? `${m}m ${sec}s` : `${m}m`
  return `${sec}s`
}

const ts = (v) => (v ? Date.parse(v) : NaN)

const STATUS_TONES = {
  assigned: 'neutral',
  pending: 'neutral',
  in_progress: 'info',
  completed: 'info',
  verification_pending: 'violet',
  verified: 'success',
  rework_required: 'error',
  rejected: 'error',
}
const statusTone = (s) => STATUS_TONES[s] || 'neutral'

const PRIORITY_TONES = { urgent: 'error', high: 'warning', medium: 'info', low: 'neutral' }

/** Title, icon and colour for each status transition in `task.history`. */
const EVENT_META = {
  assigned: { title: 'Task created & assigned', icon: UserPlus, cls: 'bg-surface-muted text-text-secondary' },
  in_progress: { title: 'Work started', icon: CirclePlay, cls: 'bg-info-soft text-info' },
  verification_pending: { title: 'Submitted for verification', icon: Send, cls: 'bg-violet-soft text-violet' },
  rework_required: { title: 'Rework requested', icon: RotateCcw, cls: 'bg-error-soft text-error' },
  rejected: { title: 'Rejected', icon: CircleX, cls: 'bg-error-soft text-error' },
  verified: { title: 'Verified & closed', icon: BadgeCheck, cls: 'bg-success-soft text-success' },
}
const eventMeta = (h) => {
  if (h.toStatus === 'in_progress' && h.fromStatus === 'rework_required') {
    return { ...EVENT_META.in_progress, title: 'Rework started' }
  }
  return (
    EVENT_META[h.toStatus] || {
      title: formatStatusLabel(h.toStatus),
      icon: CircleDot,
      cls: 'bg-surface-muted text-text-secondary',
    }
  )
}

// Notes the API writes automatically; the event title already says the same thing.
const GENERIC_NOTES = new Set(['task created and assigned', 'task started', 'task completed'])
const meaningfulNote = (note) => {
  if (!note) return null
  const n = note.trim()
  if (GENERIC_NOTES.has(n.toLowerCase())) return null
  const decision = n.match(/^verification decision:\s*(\w+)/i)
  if (decision) return null
  return n
}

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

/* ---------- sub components ---------- */

function Section({ icon: Icon, title, right, children }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
          <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
          {title}
        </h4>
        {right}
      </div>
      {children}
    </section>
  )
}

function PersonCard({ label, person }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-border bg-surface p-2.5">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
          person ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-text-secondary'
        }`}
      >
        {person ? initials(person.name) : '—'}
      </span>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
        <p className="truncate text-xs font-semibold text-text-primary">{person?.name || 'Not yet'}</p>
        {person && (
          <p className="truncate text-[10px] text-text-secondary">
            {[person.employeeId, person.role && formatStatusLabel(person.role)].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value, tone }) {
  const color = tone === 'error' ? 'text-error' : tone === 'success' ? 'text-success' : 'text-text-primary'
  return (
    <div className="rounded-xl border border-border bg-surface-muted px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
      <p className={`mt-1 text-sm font-semibold tabular-nums ${color}`}>{value}</p>
    </div>
  )
}

/* ---------- skeleton ---------- */

/** Mirrors the loaded drawer: overview, people, stats, key dates, timeline and comments. */
export function TaskDetailsSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading task details">
      {/* Overview */}
      <div className="space-y-3.5 rounded-xl border border-border bg-surface p-3.5 shadow-card">
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="ml-auto h-3.5 w-20" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <Skeleton className="h-2.5 w-14" />
            <Skeleton className="h-2.5 w-8" />
          </div>
          <Skeleton className="h-1.5 w-full rounded-full" />
        </div>
      </div>

      {/* People */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-2.5">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>

      {/* Key dates */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-14" />
        </div>
        <ol className="relative space-y-3 pl-9 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-border">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="relative">
              <Skeleton className="absolute -left-9 top-2 h-7 w-7 rounded-full" />
              <div className="space-y-2 rounded-xl border border-border bg-surface px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <div className="flex flex-col items-end space-y-1.5">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-2.5 w-10" />
                  </div>
                </div>
                {i > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-3 w-3" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Comments */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <div className="space-y-1.5 rounded-lg border border-border bg-surface-muted p-2.5">
          <div className="flex justify-between">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-2.5 w-24" />
          </div>
          <Skeleton className="h-3 w-3/4" />
        </div>
        <div className="flex items-end gap-2">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  )
}

/* ---------- main ---------- */

/**
 * Body of the task drawer for GET /tasks/:id.
 * `task` is the normalised task; `userById` resolves id-only refs such as history[].changedBy.
 */
export default function TaskDetailsContent({ task, userById = {} }) {
  const people = useMemo(() => {
    const map = { ...userById }
    ;[task.createdBy, task.assignedTo, task.verifiedBy, task.assignedBy].forEach((p) => {
      if (p && typeof p === 'object' && getId(p)) map[getId(p)] = p
    })
    return map
  }, [task, userById])

  const resolve = (ref) => {
    if (!ref) return null
    if (typeof ref === 'object') return ref
    return people[ref] || null
  }

  const history = useMemo(
    () => (Array.isArray(task.history) ? [...task.history].sort((a, b) => ts(a.changedAt) - ts(b.changedAt)) : []),
    [task.history],
  )

  const stats = useMemo(() => {
    // Hands-on time: each in_progress → next status interval.
    let workMs = 0
    let reworks = 0
    history.forEach((h, i) => {
      if (h.toStatus === 'rework_required') reworks += 1
      if (h.toStatus === 'in_progress') {
        const next = history[i + 1]
        const end = next ? ts(next.changedAt) : task.status === 'in_progress' ? Date.now() : NaN
        if (!Number.isNaN(end)) workMs += end - ts(h.changedAt)
      }
    })
    const start = ts(task.createdAt)
    const end = ts(task.verifiedAt) || ts(task.completedAt)
    const turnaround = !Number.isNaN(start) && !Number.isNaN(end) ? end - start : null

    const due = ts(task.dueDate)
    const doneAt = ts(task.completedAt)
    let dueState = null
    if (!Number.isNaN(due)) {
      if (!Number.isNaN(doneAt)) {
        dueState = doneAt <= due ? { label: 'On time', tone: 'success' } : { label: `Late ${fmtDuration(doneAt - due)}`, tone: 'error' }
      } else if (Date.now() > due) {
        dueState = { label: `Overdue ${fmtDuration(Date.now() - due)}`, tone: 'error' }
      } else {
        dueState = { label: `Due in ${fmtDuration(due - Date.now())}`, tone: null }
      }
    }
    return { workMs: workMs || null, reworks, turnaround, dueState }
  }, [history, task])

  const latestRework = [...history].reverse().find((h) => h.toStatus === 'rework_required' || h.toStatus === 'rejected')
  const needsRework = task.status === 'rework_required' || task.status === 'rejected'
  const progress = Math.min(100, Math.max(0, Number(task.progressPercent) || 0))
  const roomLabel = task.room?.roomNumber || task.roomNumber

  const dates = [
    { label: 'Created', value: task.createdAt },
    { label: 'Due', value: task.dueDate },
    { label: 'Started', value: task.startedAt },
    { label: 'Completed', value: task.completedAt },
    { label: 'Verified', value: task.verifiedAt },
  ]

  return (
    <div className="space-y-5 text-xs">
      {/* Overview */}
      <div className="rounded-xl border border-border bg-surface p-3.5 shadow-card">
        <div className="flex flex-wrap items-center gap-1.5">
          <CommonBadge tone={statusTone(task.status)} dot>
            {formatStatusLabel(task.status)}
          </CommonBadge>
          {task.priority && (
            <CommonBadge tone={PRIORITY_TONES[task.priority] || 'neutral'}>
              {formatStatusLabel(task.priority)} priority
            </CommonBadge>
          )}
          {task.category && <CommonBadge tone="primary">{formatStatusLabel(task.category)}</CommonBadge>}
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-text-secondary">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {roomLabel ? `Room ${roomLabel}` : 'General area'}
          </span>
        </div>

        <div className="mt-3 flex gap-2">
          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-text-primary">
            {task.description || task.instructions || <span className="text-text-secondary">No description provided.</span>}
          </p>
        </div>

        <div className="mt-3.5">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-text-secondary">Progress</span>
            <span className="font-semibold tabular-nums text-text-primary">{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
            <div
              className={`h-full rounded-full transition-all ${progress === 100 ? 'bg-success' : 'bg-primary'}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Open rework directive */}
      {needsRework && (
        <div className="flex gap-2.5 rounded-xl border border-error/30 bg-error-soft p-3">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden />
          <div className="min-w-0">
            <p className="font-semibold text-error">
              {task.status === 'rejected' ? 'Rejected by supervisor' : 'Rework required'}
            </p>
            <p className="mt-0.5 text-text-primary">
              {meaningfulNote(latestRework?.note) || task.reviewNote || 'Please re-check the work and resubmit.'}
            </p>
            {latestRework && (
              <p className="mt-1 text-[10px] text-text-secondary">
                {resolve(latestRework.changedBy)?.name || 'Supervisor'} · {fmtDateTime(latestRework.changedAt)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* People */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <PersonCard label="Created by" person={resolve(task.createdBy)} />
        <PersonCard label="Assigned to" person={resolve(task.assignedTo)} />
        <PersonCard label="Verified by" person={resolve(task.verifiedBy)} />
      </div>

      {/* Performance */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Turnaround" value={fmtDuration(stats.turnaround)} />
        <Stat label="Work time" value={fmtDuration(stats.workMs)} />
        <Stat label="Rework rounds" value={stats.reworks} tone={stats.reworks ? 'error' : null} />
        <Stat label="Deadline" value={stats.dueState?.label || '—'} tone={stats.dueState?.tone} />
      </div>

      {/* Key dates */}
      <Section icon={CalendarClock} title="Key dates">
        <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
          {dates.map((d) => (
            <div key={d.label} className="flex items-center justify-between px-3 py-2">
              <dt className="text-text-secondary">{d.label}</dt>
              <dd className={`tabular-nums ${d.value ? 'font-medium text-text-primary' : 'text-text-secondary'}`}>
                {d.value ? fmtDateTime(d.value) : '—'}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* Activity timeline */}
      <Section
        icon={Activity}
        title="Activity timeline"
        right={<span className="text-[11px] text-text-secondary">{history.length} events</span>}
      >
        {history.length === 0 ? (
          <p className="rounded-lg bg-surface-muted px-3 py-4 text-center text-text-secondary">
            No activity recorded yet.
          </p>
        ) : (
          <ol className="relative space-y-3 pl-9 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-border">
            {history.map((h, i) => {
              const meta = eventMeta(h)
              const Icon = meta.icon
              const actor = resolve(h.changedBy)
              const note = meaningfulNote(h.note)
              const prev = history[i - 1]
              const gap = prev ? ts(h.changedAt) - ts(prev.changedAt) : null
              return (
                <li key={`${h.changedAt}-${i}`} className="relative">
                  <span
                    className={`absolute -left-9 top-2 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-surface ${meta.cls}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <div className="rounded-xl border border-border bg-surface px-3 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary">{meta.title}</p>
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
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] tabular-nums text-text-primary">{fmtDateTime(h.changedAt)}</p>
                        {gap != null && !Number.isNaN(gap) && (
                          <p className="text-[10px] tabular-nums text-text-secondary">+{fmtDuration(gap)}</p>
                        )}
                      </div>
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
                        className={`mt-2 rounded-lg border-l-2 px-2.5 py-1.5 ${
                          h.toStatus === 'rework_required' || h.toStatus === 'rejected'
                            ? 'border-error bg-error-soft text-text-primary'
                            : 'border-border bg-surface-muted text-text-primary'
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
      </Section>
    </div>
  )
}
