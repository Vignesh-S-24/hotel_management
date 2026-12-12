import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  Circle,
  CircleCheck,
  ClipboardCheck,
  History,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Timer,
  UserRound,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import { Skeleton } from '../../../components/common/CommonLoader'
import Tabs from '../../../components/shared/Tabs'
import { formatStatusLabel } from '../../../utils/formatStatus'
import { cleaningTypeLabel, humanize, sessionDurationSeconds } from '../../hk/cleaningUtils'

/* ---------- helpers ---------- */

const idOf = (v) => (v && typeof v === 'object' ? v._id || v.id : v) || null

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

const fmtTime = (v) =>
  v ? new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'

const fmtDuration = (seconds) => {
  if (seconds == null || Number.isNaN(seconds)) return '—'
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h) return `${h}h ${m}m`
  if (m) return sec ? `${m}m ${sec}s` : `${m}m`
  return `${sec}s`
}

const personLabel = (p) => {
  if (!p) return 'Unknown'
  if (typeof p === 'string') return p
  return p.name || p.employeeId || 'Unknown'
}

const RESULT_TONES = {
  approved: 'success',
  passed: 'success',
  verified: 'success',
  rejected: 'error',
  failed: 'error',
}
const resultTone = (r) => RESULT_TONES[String(r || '').toLowerCase()] || 'warning'

const ROOM_STATUS_TONES = {
  ready: 'success',
  available: 'success',
  verified: 'success',
  inspection_pending: 'warning',
  verification_pending: 'warning',
  re_cleaning_required: 'error',
  reclean_required: 'error',
  cleaning_in_progress: 'primary',
  cleaning_completed: 'info',
}
const roomStatusTone = (s) => ROOM_STATUS_TONES[String(s || '').toLowerCase()] || 'neutral'

const SESSION_TONES = { completed: 'success', in_progress: 'primary', paused: 'warning', cancelled: 'error' }
const sessionTone = (s) => SESSION_TONES[String(s || '').toLowerCase()] || 'neutral'

/** Accepts the `GET /rooms/:id/history` response (or its `data`) and normalises it. */
export function readRoomHistory(res) {
  const d = res?.data ?? res ?? {}
  const cleaning = Array.isArray(d.cleaningHistory) ? d.cleaningHistory : []
  const verification = Array.isArray(d.verificationHistory) ? d.verificationHistory : []
  return { cleaning, verification }
}

/* ---------- sub components ---------- */

function StatTile({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-border bg-surface-muted px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">{label}</p>
      <div className="mt-1 text-sm font-semibold text-text-primary">{value}</div>
      {hint && <p className="mt-0.5 truncate text-[11px] text-text-secondary">{hint}</p>}
    </div>
  )
}

function MetaItem({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {children}
    </span>
  )
}

function ChecklistProgress({ completed, total }) {
  const pct = total ? Math.round((completed / total) * 100) : 0
  const tone = pct === 100 ? 'bg-success' : pct >= 50 ? 'bg-warning' : 'bg-error'
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
        <div className={`h-full rounded-full ${tone} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium tabular-nums text-text-primary">
        {completed}/{total}
      </span>
    </div>
  )
}

function CleaningCard({ session, verification }) {
  const [open, setOpen] = useState(false)
  const checklist = session.checklist || {}
  const items = Array.isArray(checklist.items) ? checklist.items : []
  const total = checklist.totalCount ?? items.length
  const completed = checklist.completedCount ?? items.filter((i) => i.completed).length
  const duration = sessionDurationSeconds(session)
  const hk = session.housekeeper

  return (
    <div className="rounded-xl border border-border bg-surface p-3.5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">
            {cleaningTypeLabel(session.cleaningType) || 'Cleaning'}
          </p>
          <p className="mt-0.5 text-[11px] text-text-secondary">{fmtDateTime(session.startedAt || session.createdAt)}</p>
        </div>
        <CommonBadge tone={sessionTone(session.status)} dot>
          {formatStatusLabel(session.status)}
        </CommonBadge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <MetaItem icon={UserRound}>
          <span className="font-medium text-text-primary">{personLabel(hk)}</span>
          {hk?.employeeId && <span className="text-text-secondary">· {hk.employeeId}</span>}
        </MetaItem>
        <MetaItem icon={Timer}>{fmtDuration(duration)}</MetaItem>
        {session.totalPausedSeconds > 0 && (
          <MetaItem icon={Circle}>Paused {fmtDuration(session.totalPausedSeconds)}</MetaItem>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-surface-muted px-3 py-2 text-xs">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-text-secondary">Started</p>
          <p className="mt-0.5 font-medium tabular-nums text-text-primary">{fmtTime(session.startedAt)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-text-secondary">Ended</p>
          <p className="mt-0.5 font-medium tabular-nums text-text-primary">{fmtTime(session.endedAt)}</p>
        </div>
      </div>

      {total > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex w-full items-center gap-2 text-left"
          >
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
            <span className="text-xs font-medium text-text-primary">Checklist</span>
            <div className="flex-1">
              <ChecklistProgress completed={completed} total={total} />
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-text-secondary transition-transform ${open ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>

          {open && (
            <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
              {items.map((item) => (
                <li
                  key={item.code || item.label}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-surface-muted"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {item.completed ? (
                      <CircleCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-label="Done" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-label="Not done" />
                    )}
                    <span className={`truncate ${item.completed ? 'text-text-primary' : 'text-text-secondary'}`}>
                      {item.label || humanize(item.code)}
                    </span>
                  </span>
                  {item.completedAt && (
                    <span className="shrink-0 text-[10px] tabular-nums text-text-secondary">
                      {fmtTime(item.completedAt)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {session.notes && (
        <p className="mt-3 rounded-lg bg-surface-muted px-3 py-2 text-xs text-text-secondary">{session.notes}</p>
      )}

      {verification && (
        <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-xs">
          <span className="text-text-secondary">Inspection outcome</span>
          <CommonBadge tone={resultTone(verification.result)}>{formatStatusLabel(verification.result)}</CommonBadge>
        </div>
      )}
    </div>
  )
}

function VerificationCard({ record }) {
  const inspector = record.inspector
  const checklist = Array.isArray(record.checklist) ? record.checklist : []
  const result = String(record.result || '').toLowerCase()

  return (
    <div className="rounded-xl border border-border bg-surface p-3.5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">
            Inspection {result ? formatStatusLabel(result).toLowerCase() : 'recorded'}
          </p>
          <p className="mt-0.5 text-[11px] text-text-secondary">{fmtDateTime(record.verifiedAt || record.createdAt)}</p>
        </div>
        <CommonBadge tone={resultTone(record.result)} dot>
          {formatStatusLabel(record.result)}
        </CommonBadge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <MetaItem icon={UserRound}>
          <span className="font-medium text-text-primary">{personLabel(inspector)}</span>
          {inspector?.employeeId && <span>· {inspector.employeeId}</span>}
          {inspector?.role && <span>· {humanize(inspector.role)}</span>}
        </MetaItem>
      </div>

      {(record.previousStatus || record.newStatus) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-surface-muted px-3 py-2">
          <span className="text-[10px] uppercase tracking-wider text-text-secondary">Room status</span>
          <CommonBadge tone={roomStatusTone(record.previousStatus)}>{formatStatusLabel(record.previousStatus)}</CommonBadge>
          <ArrowRight className="h-3.5 w-3.5 text-text-secondary" aria-hidden />
          <CommonBadge tone={roomStatusTone(record.newStatus)}>{formatStatusLabel(record.newStatus)}</CommonBadge>
        </div>
      )}

      {record.comments && (
        <div className="mt-3 flex gap-2 rounded-lg border-l-2 border-border bg-surface-muted px-3 py-2 text-xs text-text-primary">
          <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
          <p className="whitespace-pre-line break-words">{record.comments}</p>
        </div>
      )}

      {checklist.length > 0 && (
        <ul className="mt-3 space-y-1">
          {checklist.map((item, i) => {
            const ok = item.passed ?? item.completed ?? item.ok
            const label = item.label || item.item || humanize(item.code || '')
            const note = item.notes || item.remarks
            return (
              <li key={item.code || item.label || item.item || i} className="flex items-center gap-1.5 text-xs">
                {ok ? (
                  <CircleCheck className="h-3.5 w-3.5 text-success" aria-hidden />
                ) : (
                  <ShieldX className="h-3.5 w-3.5 text-error" aria-hidden />
                )}
                <span className="text-text-primary">{label}</span>
                {note && <span className="text-text-secondary">— {note}</span>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

const NODE_STYLES = {
  cleaning: { icon: Sparkles, cls: 'bg-primary-soft text-primary' },
  success: { icon: ShieldCheck, cls: 'bg-success-soft text-success' },
  error: { icon: ShieldX, cls: 'bg-error-soft text-error' },
  warning: { icon: ShieldAlert, cls: 'bg-warning-soft text-warning' },
}

/* ---------- skeleton ---------- */

function TimelineCardSkeleton({ withChecklist = false }) {
  return (
    <li className="relative">
      <Skeleton className="absolute -left-9 top-3 h-7 w-7 rounded-full" />
      <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-14" />
        </div>
        {withChecklist ? (
          <>
            <Skeleton className="h-12 w-full rounded-lg" />
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-1.5 flex-1 rounded-full" />
              <Skeleton className="h-3.5 w-8" />
            </div>
          </>
        ) : (
          <>
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-8 w-3/4 rounded-lg" />
          </>
        )}
      </div>
    </li>
  )
}

/** Mirrors the loaded layout: stat tiles, filter tabs and timeline cards. */
export function RoomActivityHistorySkeleton({ withHeading = false }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading room history">
      {withHeading && <Skeleton className="h-4 w-56" />}
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        ))}
      </div>
      <div className="flex gap-4 border-b border-border pb-2.5 pt-1">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-24" />
      </div>
      <ol className="relative space-y-4 pl-9 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-border">
        <TimelineCardSkeleton />
        <TimelineCardSkeleton withChecklist />
      </ol>
    </div>
  )
}

/* ---------- main ---------- */

export default function RoomActivityHistory({ historyRes, isLoading }) {
  const [filter, setFilter] = useState('all')
  const { cleaning, verification } = useMemo(() => readRoomHistory(historyRes), [historyRes])

  const verificationBySession = useMemo(() => {
    const map = new Map()
    // Keep the latest verification per cleaning session.
    ;[...verification]
      .sort((a, b) => Date.parse(a.verifiedAt || a.createdAt) - Date.parse(b.verifiedAt || b.createdAt))
      .forEach((v) => {
        const sid = idOf(v.cleaningSession)
        if (sid) map.set(sid, v)
      })
    return map
  }, [verification])

  const events = useMemo(() => {
    const list = [
      ...cleaning.map((s) => ({
        kind: 'cleaning',
        key: `c-${idOf(s)}`,
        at: s.endedAt || s.startedAt || s.createdAt,
        data: s,
      })),
      ...verification.map((v) => ({
        kind: 'verification',
        key: `v-${idOf(v)}`,
        at: v.verifiedAt || v.createdAt,
        data: v,
      })),
    ]
    return list.sort((a, b) => Date.parse(b.at || 0) - Date.parse(a.at || 0))
  }, [cleaning, verification])

  const visible = filter === 'all' ? events : events.filter((e) => e.kind === filter)

  const stats = useMemo(() => {
    const done = cleaning.filter((s) => s.status === 'completed')
    const durations = done.map(sessionDurationSeconds).filter((n) => typeof n === 'number')
    const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null
    const lastClean = [...cleaning].sort(
      (a, b) => Date.parse(b.endedAt || b.startedAt || 0) - Date.parse(a.endedAt || a.startedAt || 0),
    )[0]
    const lastInspection = [...verification].sort(
      (a, b) => Date.parse(b.verifiedAt || b.createdAt || 0) - Date.parse(a.verifiedAt || a.createdAt || 0),
    )[0]
    return { completed: done.length, avg, lastClean, lastInspection }
  }, [cleaning, verification])

  return (
    <section className="space-y-3">
      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
        <History className="h-3.5 w-3.5 text-primary" aria-hidden />
        Room Activity & Cleaning History
      </h4>

      {isLoading ? (
        <RoomActivityHistorySkeleton />
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface-muted px-4 py-8 text-center">
          <History className="h-6 w-6 text-text-secondary" aria-hidden />
          <p className="mt-2 text-sm font-medium text-text-primary">No activity yet</p>
          <p className="mt-0.5 text-xs text-text-secondary">
            Cleaning sessions and inspections for this room will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            <StatTile
              label="Cleanings"
              value={stats.completed}
              hint={stats.lastClean ? `Last ${fmtDateTime(stats.lastClean.endedAt || stats.lastClean.startedAt)}` : null}
            />
            <StatTile label="Avg duration" value={fmtDuration(stats.avg)} hint="Completed sessions" />
            <StatTile
              label="Last inspection"
              value={
                stats.lastInspection ? (
                  <CommonBadge tone={resultTone(stats.lastInspection.result)} dot>
                    {formatStatusLabel(stats.lastInspection.result)}
                  </CommonBadge>
                ) : (
                  <span className="text-text-secondary">—</span>
                )
              }
              hint={stats.lastInspection ? `by ${personLabel(stats.lastInspection.inspector)}` : 'Not inspected'}
            />
          </div>

          <Tabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { value: 'all', label: 'All', count: events.length },
              { value: 'cleaning', label: 'Cleaning', count: cleaning.length },
              { value: 'verification', label: 'Inspections', count: verification.length },
            ]}
          />

          {visible.length === 0 ? (
            <p className="rounded-lg bg-surface-muted px-3 py-4 text-center text-xs text-text-secondary">
              Nothing recorded in this category yet.
            </p>
          ) : (
            <ol className="relative space-y-4 pl-9 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-border">
              {visible.map((ev) => {
                const node =
                  ev.kind === 'cleaning' ? NODE_STYLES.cleaning : NODE_STYLES[resultTone(ev.data.result)]
                const Icon = node.icon
                return (
                  <li key={ev.key} className="relative">
                    <span
                      className={`absolute -left-9 top-3 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-surface ${node.cls}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    {ev.kind === 'cleaning' ? (
                      <CleaningCard session={ev.data} verification={verificationBySession.get(idOf(ev.data))} />
                    ) : (
                      <VerificationCard record={ev.data} />
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
