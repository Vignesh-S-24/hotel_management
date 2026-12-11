import { useMemo, useState } from 'react'
import {
  CalendarClock,
  ChevronDown,
  CircleCheck,
  Circle,
  ClipboardCheck,
  Gauge,
  Pause,
  StickyNote,
  Timer,
  UserRound,
} from 'lucide-react'
import CommonBadge from '../../components/common/CommonBadge'
import CommonButton from '../../components/common/CommonButton'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import { Skeleton } from '../../components/common/CommonLoader'
import { useCleaningSession } from '../../hooks/cleaning/useCleaningHooks'
import { extractItem, getId } from '../../utils/apiData'
import { formatStatusLabel } from '../../utils/formatStatus'
import { cleaningTypeLabel, formatDurationText, humanize, sessionDurationSeconds, sessionStatusTone } from './cleaningUtils'

export const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—'
const fmtTime = (v) => (v ? new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—')

const ROOM_STATUS_TONES = {
  ready: 'success',
  available: 'success',
  inspection_pending: 'violet',
  verification_pending: 'violet',
  re_cleaning_required: 'error',
  cleaning_in_progress: 'primary',
  cleaning_required: 'warning',
}

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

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

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-border bg-surface-muted px-3 py-2.5">
      <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-text-secondary">
        <Icon className="h-3 w-3" aria-hidden />
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-text-primary">{value}</p>
    </div>
  )
}

function SessionBody({ session }) {
  const [showAll, setShowAll] = useState(false)
  const secs = sessionDurationSeconds(session)
  const items = session.checklist?.items || []
  const done = session.checklist?.completedCount ?? items.filter((i) => i.completed).length
  const total = session.checklist?.totalCount ?? items.length
  const pct = total ? Math.round((done / total) * 100) : 0
  const missed = items.filter((i) => !i.completed)
  const visibleItems = showAll ? items : items.slice(0, 8)
  const hk = session.housekeeper
  const room = session.room
  const allDone = session.checklist?.isAllCompleted ?? (total > 0 && done === total)
  const lastTickAt = items.reduce((max, i) => (i.completedAt && (!max || i.completedAt > max) ? i.completedAt : max), null)
  const perTask = secs !== null && done ? secs / done : null

  return (
    <div className="space-y-5 text-xs">
      {/* Summary */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-soft text-primary">
            <span className="text-[8px] font-semibold uppercase tracking-wider">Room</span>
            <span className="text-base font-bold leading-tight tabular-nums">{room?.roomNumber || session.roomNumber || '—'}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <CommonBadge tone={sessionStatusTone(session.status)} dot>
                {humanize(session.status || '')}
              </CommonBadge>
              {session.cleaningType && <CommonBadge tone="primary">{cleaningTypeLabel(session.cleaningType)}</CommonBadge>}
              {allDone && <CommonBadge tone="success">All tasks done</CommonBadge>}
            </div>
            <p className="mt-1.5 text-[11px] text-text-secondary">
              {[room?.roomType && formatStatusLabel(room.roomType), room?.floor !== undefined && room?.floor !== null ? `Floor ${room.floor}` : null, fmtDateTime(session.startedAt || session.createdAt)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Stat icon={Timer} label="Time taken" value={formatDurationText(secs)} />
          <Stat
            icon={session.totalPausedSeconds ? Pause : Gauge}
            label={session.totalPausedSeconds ? 'Paused' : 'Per task'}
            value={session.totalPausedSeconds ? formatDurationText(session.totalPausedSeconds) : formatDurationText(perTask)}
          />
          <Stat icon={ClipboardCheck} label="Checklist" value={total ? `${done}/${total}` : '—'} />
        </div>

        {room?.status && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-surface-muted px-3 py-2">
            <span className="text-[11px] text-text-secondary">Room status now</span>
            <CommonBadge tone={ROOM_STATUS_TONES[room.status] || 'neutral'} dot>
              {formatStatusLabel(room.status)}
            </CommonBadge>
          </div>
        )}
      </div>

      {/* Housekeeper */}
      <Section icon={UserRound} title="Housekeeper">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
            {initials(hk?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text-primary">{hk?.name || '—'}</p>
            {hk?.employeeId && <p className="text-[11px] text-text-secondary">ID {hk.employeeId}</p>}
          </div>
          {hk?.role && <CommonBadge tone="neutral">{formatStatusLabel(hk.role)}</CommonBadge>}
        </div>
      </Section>

      {/* Timing */}
      <Section icon={CalendarClock} title="Timing">
        <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[
            ['Started', fmtDateTime(session.startedAt)],
            ['Last task ticked', lastTickAt ? fmtDateTime(lastTickAt) : '—'],
            ['Submitted for inspection', fmtDateTime(session.completedAt || session.endedAt)],
            ...(session.pausedAt ? [['Last paused', fmtDateTime(session.pausedAt)]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <dt className="text-text-secondary">{k}</dt>
              <dd className="text-right font-medium tabular-nums text-text-primary">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* Checklist */}
      {total > 0 && (
        <Section icon={ClipboardCheck} title="Checklist" right={<span className="text-[11px] tabular-nums text-text-secondary">{pct}%</span>}>
          <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <div className={`h-full rounded-full ${pct === 100 ? 'bg-success' : 'bg-warning'}`} style={{ width: `${pct}%` }} />
            </div>
            {missed.length > 0 && (
              <p className="rounded-lg bg-warning-soft px-2.5 py-1.5 text-warning">
                Not done: {missed.map((m) => m.label || m.code).join(', ')}
              </p>
            )}
            <ul className="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
              {visibleItems.map((item) => (
                <li key={item.code || item.label} className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {item.completed ? (
                      <CircleCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-label="Done" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-label="Not done" />
                    )}
                    <span className={`truncate ${item.completed ? 'text-text-primary' : 'text-text-secondary'}`}>{item.label || item.code}</span>
                  </span>
                  {item.completedAt && <span className="shrink-0 text-[10px] tabular-nums text-text-secondary">{fmtTime(item.completedAt)}</span>}
                </li>
              ))}
            </ul>
            {items.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                {showAll ? 'Show less' : `Show all ${items.length} items`}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAll ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            )}
          </div>
        </Section>
      )}

      {session.notes && (
        <Section icon={StickyNote} title="Notes">
          <p className="whitespace-pre-line break-words rounded-xl border-l-2 border-primary bg-surface-muted px-3 py-2.5 leading-5 text-text-primary">
            {session.notes}
          </p>
        </Section>
      )}
    </div>
  )
}

function SessionSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading cleaning session">
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-3">
          <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="flex gap-1.5">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-28 rounded-full" />
            </div>
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="h-4 w-10" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-14" />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex justify-between px-3 py-3">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3">
          <Skeleton className="h-1.5 w-full rounded-full" />
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-4/5" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** GET /cleaning/:id — everything shown comes from this response. */
export default function CleaningSessionDrawer({ sessionId, onClose }) {
  const query = useCleaningSession(sessionId)
  const session = useMemo(() => {
    const raw = extractItem(query.data, 'session')
    return raw && getId(raw) ? raw : null
  }, [query.data])

  return (
    <CommonDrawer
      open={Boolean(sessionId)}
      onClose={onClose}
      title={session ? `Room ${session.room?.roomNumber || session.roomNumber || ''} · cleaning session` : 'Cleaning session'}
      description={session ? cleaningTypeLabel(session.cleaningType) || 'Cleaning' : 'Loading session…'}
      width="sm:max-w-lg"
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {query.isError ? (
        <CommonEmptyState
          variant="error"
          compact
          title="Couldn't load this session"
          description="Check your connection and try again."
          action={
            <CommonButton variant="secondary" onClick={() => query.refetch()}>
              Retry
            </CommonButton>
          }
        />
      ) : query.isLoading || !session ? (
        <SessionSkeleton />
      ) : (
        <SessionBody session={session} />
      )}
    </CommonDrawer>
  )
}
