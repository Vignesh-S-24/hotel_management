import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BedDouble,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock,
  Hourglass,
  Play,
  Shirt,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import { Skeleton } from '../../../components/common/CommonLoader'
import { ROOM_STATUS } from '../../../utils/constants'
import { ROOM_STATUS_TONES, roomStatusLabel } from '../../fo/verificationUtils'

const humanize = (v = '') =>
  String(v)
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase())

const TO_CLEAN = [ROOM_STATUS.CLEANING_REQUIRED, ROOM_STATUS.CLEANING_ASSIGNED, ROOM_STATUS.RE_CLEANING_REQUIRED]

/** What the housekeeper can do next with a room. */
function roomAction(status) {
  if (TO_CLEAN.includes(status)) return { label: status === ROOM_STATUS.RE_CLEANING_REQUIRED ? 'Re-clean' : 'Start cleaning', primary: true }
  if (status === ROOM_STATUS.CLEANING_IN_PROGRESS) return { label: 'Continue', primary: true }
  if (status === ROOM_STATUS.INSPECTION_PENDING || status === ROOM_STATUS.CLEANING_COMPLETED)
    return { label: 'Waiting for inspection', primary: false, disabled: true }
  return { label: 'Open', primary: false }
}

/**
 * Housekeeping dashboard for GET /dashboard (or /dashboard/hk) as an HK user:
 * { assignedRoomsCount, assignedRooms[], pendingCleaning, activeCleaning, completedCleaning,
 *   myTasks{status:n}, myStockRequests{status:n}, myLaundryTasks{status:n} }
 */
export default function HkOverview({ data, isLoading }) {
  const rooms = Array.isArray(data?.assignedRooms) ? data.assignedRooms : []
  const assignedCount = Number(data?.assignedRoomsCount ?? rooms.length) || 0
  const pending = Number(data?.pendingCleaning) || 0
  const active = Number(data?.activeCleaning) || 0
  const completed = Number(data?.completedCleaning) || 0

  // Rooms to act on first: in progress, then re-clean, then assigned, then the rest.
  const rank = (s) =>
    s === ROOM_STATUS.CLEANING_IN_PROGRESS ? 0 : s === ROOM_STATUS.RE_CLEANING_REQUIRED ? 1 : TO_CLEAN.includes(s) ? 2 : 3
  const sortedRooms = [...rooms].sort(
    (a, b) => rank(a.status) - rank(b.status) || String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true }),
  )
  const nextRoom = sortedRooms.find((r) => rank(r.status) < 3)

  const kpis = [
    { label: 'My rooms', value: assignedCount, hint: 'Assigned to me', icon: BedDouble, iconBg: 'bg-blue-50 text-blue-600' },
    { label: 'To clean', value: pending, hint: 'Not started yet', icon: Hourglass, iconBg: 'bg-amber-50 text-amber-600' },
    { label: 'Cleaning now', value: active, hint: 'Timer running', icon: Timer, iconBg: 'bg-violet-soft text-violet' },
    { label: 'Completed', value: completed, hint: 'Sessions finished', icon: CheckCircle2, iconBg: 'bg-emerald-50 text-emerald-600' },
  ]

  const workCards = [
    { key: 'tasks', title: 'My tasks', icon: ClipboardList, counts: data?.myTasks, to: '/app/tasks', empty: 'No tasks right now' },
    { key: 'stock', title: 'My stock requests', icon: Boxes, counts: data?.myStockRequests, to: '/app/my-stock', empty: 'No stock requests' },
    { key: 'laundry', title: 'My laundry tasks', icon: Shirt, counts: data?.myLaundryTasks, to: '/app/laundry', empty: 'No laundry tasks' },
  ]

  return (
    <div className="space-y-3">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(({ label, value, hint, icon: Icon, iconBg }) => (
          <div key={label} className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-text-secondary">{label}</div>
              {isLoading ? (
                <Skeleton className="mt-1 h-7 w-10" />
              ) : (
                <div className="text-2xl font-bold tabular-nums text-text-primary">{value}</div>
              )}
              <div className="truncate text-[11px] text-text-secondary">{hint}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Next room call-to-action */}
      {!isLoading && nextRoom && (
        <Link
          to={`/app/cleaning-timer?room=${nextRoom._id}`}
          className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-[#1B2A56] via-[#203469] to-[#13204A] p-4 text-white shadow-md transition hover:shadow-lg sm:p-5"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E3BE6A] text-base font-bold text-[#1B2A56]">
            {nextRoom.roomNumber}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-blue-100/70">Next up</p>
            <p className="truncate text-base font-semibold">
              {nextRoom.status === ROOM_STATUS.CLEANING_IN_PROGRESS ? 'Continue cleaning' : 'Start cleaning'} Room{' '}
              {nextRoom.roomNumber}
            </p>
            <p className="truncate text-xs capitalize text-blue-100/80">
              {nextRoom.roomType} · Floor {nextRoom.floor ?? '—'} · {roomStatusLabel(nextRoom.status)}
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[#1B2A56] sm:inline-flex">
            <Play className="h-4 w-4 fill-current" aria-hidden /> Go
          </span>
          <ArrowRight className="h-5 w-5 sm:hidden" aria-hidden />
        </Link>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* My rooms */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BedDouble className="h-4 w-4 text-text-primary" />
              <h2 className="text-sm font-bold text-text-primary sm:text-base">My rooms</h2>
            </div>
            <Link to="/app/cleaning-timer" className="flex items-center gap-1 text-xs font-semibold text-primary hover:opacity-80">
              Cleaning timer <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 rounded-xl" />
              <Skeleton className="h-14 rounded-xl" />
            </div>
          ) : sortedRooms.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success-soft text-success">
                <Sparkles className="h-5 w-5" aria-hidden />
              </span>
              <p className="text-sm font-semibold text-text-primary">No rooms assigned</p>
              <p className="text-xs text-text-secondary">New rooms will appear here when they are assigned to you.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {sortedRooms.map((room) => {
                const action = roomAction(room.status)
                return (
                  <li
                    key={room._id}
                    className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-surface-muted/40"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-sm font-bold text-primary">
                      {room.roomNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text-primary">Room {room.roomNumber}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-xs capitalize text-text-secondary">
                          {room.roomType || '—'} · Floor {room.floor ?? '—'}
                        </span>
                        <CommonBadge tone={ROOM_STATUS_TONES[room.status] || 'neutral'} dot>
                          {roomStatusLabel(room.status)}
                        </CommonBadge>
                      </div>
                    </div>
                    {action.disabled ? (
                      <span className="hidden shrink-0 items-center gap-1 text-xs text-text-secondary sm:inline-flex">
                        <Clock className="h-3.5 w-3.5" aria-hidden /> {action.label}
                      </span>
                    ) : (
                      <Link
                        to={`/app/cleaning-timer?room=${room._id}`}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          action.primary
                            ? 'bg-primary text-white hover:bg-primary-hover'
                            : 'border border-border text-text-primary hover:bg-surface-muted'
                        }`}
                      >
                        {action.primary && <Play className="h-3.5 w-3.5 fill-current" aria-hidden />}
                        {action.label}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* My work */}
        <div className="space-y-4 lg:col-span-5">
          {workCards.map(({ key, title, icon: Icon, counts, to, empty }) => {
            const entries = Object.entries(counts || {}).filter(([, n]) => Number(n) > 0)
            const total = entries.reduce((n, [, v]) => n + Number(v), 0)
            return (
              <Link
                key={key}
                to={to}
                className="block rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-text-primary" />
                    <h2 className="text-sm font-bold text-text-primary">{title}</h2>
                  </div>
                  <span className="flex items-center gap-1 text-xs text-text-secondary">
                    <span className="font-semibold tabular-nums text-text-primary">{isLoading ? '…' : total}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                </div>
                {!isLoading && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entries.length === 0 ? (
                      <span className="text-xs text-text-secondary">{empty}</span>
                    ) : (
                      entries.map(([status, n]) => (
                        <span
                          key={status}
                          className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-xs text-text-secondary"
                        >
                          {humanize(status)}
                          <span className="font-semibold tabular-nums text-text-primary">{n}</span>
                        </span>
                      ))
                    )}
                  </div>
                )}
              </Link>
            )
          })}

          <Link
            to="/app/maintenance"
            className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-4 text-sm transition hover:border-error/40 hover:bg-error-soft/30"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-error-soft text-error">
              <Wrench className="h-4 w-4" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block font-semibold text-text-primary">Found a problem in a room?</span>
              <span className="block text-xs text-text-secondary">Report it to maintenance</span>
            </span>
            <ArrowRight className="h-4 w-4 text-text-secondary" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  )
}
