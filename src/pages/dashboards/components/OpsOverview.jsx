import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BedDouble,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock,
  Paintbrush,
  RotateCcw,
  ShieldCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react'
import { ROLES, ROOM_STATUS } from '../../../utils/constants'
import BarList from '../../../components/shared/BarList'
import { Skeleton } from '../../../components/common/CommonLoader'

const DONUT_COLORS = {
  ready: '#10b981',
  occupied: '#2563eb',
  cleaning: '#f97316',
  inspection: '#8b5cf6',
  other: '#94a3b8',
}

// Room statuses (rooms.byStatus keys) grouped into the donut's segments.
const ROOM_GROUPS = {
  ready: [ROOM_STATUS.AVAILABLE, ROOM_STATUS.READY],
  occupied: [ROOM_STATUS.NOT_AVAILABLE],
  cleaning: [
    ROOM_STATUS.CLEANING_REQUIRED,
    ROOM_STATUS.CLEANING_ASSIGNED,
    ROOM_STATUS.CLEANING_IN_PROGRESS,
    ROOM_STATUS.RE_CLEANING_REQUIRED,
  ],
  inspection: [ROOM_STATUS.INSPECTION_PENDING, ROOM_STATUS.CLEANING_COMPLETED],
}

const STAFF_ROLE_LABELS = {
  [ROLES.OWNER]: 'Owners',
  [ROLES.SUPERVISOR]: 'Supervisors',
  [ROLES.FO]: 'Front office',
  [ROLES.HK]: 'Housekeepers',
}
const STAFF_ROLE_ORDER = [ROLES.HK, ROLES.FO, ROLES.SUPERVISOR, ROLES.OWNER]

const humanize = (v = '') =>
  String(v)
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase())

const sumKeys = (obj, keys) => keys.reduce((n, k) => n + (Number(obj?.[k]) || 0), 0)

const byStatusItems = (obj, to) =>
  Object.entries(obj || {})
    .filter(([, v]) => Number(v) > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({ key: k, label: humanize(k), value: Number(v), to }))

function DonutChart({ segments, total }) {
  const [hoveredSeg, setHoveredSeg] = useState(null)
  const size = 148
  const strokeWidth = 18
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  let cumulative = 0

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {hoveredSeg && (
        <div className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-slate-900 px-2.5 py-1.5 text-[11px] text-white shadow-lg">
          <span className="font-bold">{hoveredSeg.label}:</span> <span className="tabular-nums">{hoveredSeg.count}</span>{' '}
          <span className="text-slate-300">({total > 0 ? Math.round((hoveredSeg.count / total) * 100) : 0}%)</span>
        </div>
      )}
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="transparent" stroke="#f1f5f9" strokeWidth={strokeWidth} />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.count <= 0) return null
            const fraction = seg.count / total
            const dashLength = Math.max(fraction * circumference - 2, 0)
            const dashOffset = -cumulative * circumference
            cumulative += fraction
            return (
              <circle
                key={seg.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth={hoveredSeg?.key === seg.key ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredSeg(seg)}
                onMouseLeave={() => setHoveredSeg(null)}
              />
            )
          })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-black leading-none text-text-primary">{total}</span>
        <span className="mt-1 text-[11px] font-medium text-text-secondary">Rooms</span>
      </div>
    </div>
  )
}

// Colour styles for quick-action tiles, picked per page by `tone`.
const QUICK_TONES = {
  blue: { cls: 'bg-blue-50/80 hover:bg-blue-100/80 border-blue-200/50 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 dark:border-blue-500/20', ic: 'text-blue-600 dark:text-blue-400' },
  sky: { cls: 'bg-sky-50/80 hover:bg-sky-100/80 border-sky-200/50 dark:bg-sky-500/10 dark:hover:bg-sky-500/20 dark:border-sky-500/20', ic: 'text-sky-600 dark:text-sky-400' },
  purple: { cls: 'bg-purple-50/80 hover:bg-purple-100/80 border-purple-200/50 dark:bg-purple-500/10 dark:hover:bg-purple-500/20 dark:border-purple-500/20', ic: 'text-purple-600 dark:text-purple-400' },
  emerald: { cls: 'bg-emerald-50/80 hover:bg-emerald-100/80 border-emerald-200/50 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:border-emerald-500/20', ic: 'text-emerald-600 dark:text-emerald-400' },
  amber: { cls: 'bg-amber-50/80 hover:bg-amber-100/80 border-amber-200/50 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 dark:border-amber-500/20', ic: 'text-amber-600 dark:text-amber-400' },
  rose: { cls: 'bg-rose-50/80 hover:bg-rose-100/80 border-rose-200/50 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 dark:border-rose-500/20', ic: 'text-rose-600 dark:text-rose-400' },
}

/**
 * Operations overview used by the owner, supervisor and front-office dashboards.
 * `d` is the API's { rooms, tasks, maintenance, stockAlerts, staffOverview };
 * `quickActions` is [{ to, icon, label, tone }].
 */
export default function OpsOverview({ d, isLoading, isOwner = false, quickActions = [] }) {
  const navigate = useNavigate()

  // ---------- Rooms ----------
  const rooms = useMemo(() => d.rooms || {}, [d.rooms])
  const roomsByStatus = useMemo(() => rooms.byStatus || {}, [rooms])
  const roomBreakdown = useMemo(() => {
    const grouped = Object.values(ROOM_GROUPS).flat()
    const counts = {
      ready: sumKeys(roomsByStatus, ROOM_GROUPS.ready),
      occupied: sumKeys(roomsByStatus, ROOM_GROUPS.occupied),
      cleaning: sumKeys(roomsByStatus, ROOM_GROUPS.cleaning),
      inspection: sumKeys(roomsByStatus, ROOM_GROUPS.inspection),
      other: Object.entries(roomsByStatus)
        .filter(([k]) => !grouped.includes(k))
        .reduce((n, [, v]) => n + (Number(v) || 0), 0),
    }
    const list = [
      { key: 'ready', label: 'Ready / available', count: counts.ready, color: DONUT_COLORS.ready },
      { key: 'occupied', label: 'Occupied', count: counts.occupied, color: DONUT_COLORS.occupied },
      { key: 'cleaning', label: 'Cleaning', count: counts.cleaning, color: DONUT_COLORS.cleaning },
      { key: 'inspection', label: 'Inspection', count: counts.inspection, color: DONUT_COLORS.inspection },
    ]
    if (counts.other > 0) list.push({ key: 'other', label: 'Other', count: counts.other, color: DONUT_COLORS.other })
    const total = Number(rooms.total) || list.reduce((n, s) => n + s.count, 0)
    return { total, list, counts }
  }, [roomsByStatus, rooms.total])

  const readyRooms = roomBreakdown.counts.ready
  const cleaningRooms = roomBreakdown.counts.cleaning
  const inspectionPending = Number(rooms.inspectionPending) || sumKeys(roomsByStatus, ROOM_GROUPS.inspection)
  const cleaningRequired = Number(rooms.cleaningRequired) || Number(roomsByStatus[ROOM_STATUS.CLEANING_REQUIRED]) || 0
  const recleanRooms = Number(roomsByStatus[ROOM_STATUS.RE_CLEANING_REQUIRED]) || 0
  const readyPct = roomBreakdown.total > 0 ? Math.round((readyRooms / roomBreakdown.total) * 100) : 0

  // ---------- Tasks ----------
  const tasks = d.tasks || {}
  const tasksByStatus = tasks.byStatus || {}
  const tasksPending = Number(tasks.pending) || 0
  const tasksInProgress = Number(tasksByStatus.in_progress) || 0
  const tasksToVerify = Number(tasks.verificationPending) || 0

  // ---------- Maintenance ----------
  const maintenance = d.maintenance || {}
  const maintenancePending = Number(maintenance.pending) || 0

  // ---------- Stock ----------
  const stockAlerts = d.stockAlerts || {}
  const stockItems = Array.isArray(stockAlerts.items) ? stockAlerts.items : []
  const stockAlertCount = Number(stockAlerts.count) || stockItems.length

  // ---------- Staff ----------
  const staff = useMemo(() => {
    const rows = Array.isArray(d.staffOverview) ? d.staffOverview : []
    const map = {}
    rows.forEach((r) => {
      const role = r?._id?.role || r?.role || 'other'
      const availability = r?._id?.availability || r?.availability || 'unknown'
      map[role] ??= { role, available: 0, busy: 0, total: 0 }
      const n = Number(r.count) || 0
      map[role].total += n
      if (availability === 'available') map[role].available += n
      else map[role].busy += n
    })
    const order = (role) => {
      const i = STAFF_ROLE_ORDER.indexOf(role)
      return i === -1 ? 99 : i
    }
    const list = Object.values(map).sort((a, b) => order(a.role) - order(b.role))
    return {
      list,
      total: list.reduce((n, r) => n + r.total, 0),
      available: list.reduce((n, r) => n + r.available, 0),
      hkUnavailable: map[ROLES.HK]?.busy || 0,
    }
  }, [d.staffOverview])

  // ---------- Needs attention ----------
  const attentionItems = [
    cleaningRequired > 0 && {
      id: 'assign',
      icon: AlertCircle,
      iconBg: 'bg-amber-100 text-amber-700',
      title: `${cleaningRequired} room${cleaningRequired > 1 ? 's' : ''} need cleaning`,
      subtitle: 'Waiting for a housekeeper',
      to: '/app/rooms',
      cta: 'Assign',
    },
    inspectionPending > 0 && {
      id: 'inspection',
      icon: ClipboardCheck,
      iconBg: 'bg-purple-50 text-purple-600',
      title: `${inspectionPending} room${inspectionPending > 1 ? 's' : ''} need inspection`,
      subtitle: 'Cleaned and waiting for a check',
      to: '/app/room-verification',
    },
    recleanRooms > 0 && {
      id: 'reclean',
      icon: RotateCcw,
      iconBg: 'bg-rose-50 text-rose-600',
      title: `${recleanRooms} room${recleanRooms > 1 ? 's' : ''} need re-cleaning`,
      subtitle: 'Failed inspection, sent back to housekeeping',
      to: '/app/rooms',
    },
    tasksToVerify > 0 && {
      id: 'tasks',
      icon: ShieldCheck,
      iconBg: 'bg-blue-50 text-blue-600',
      title: `${tasksToVerify} task${tasksToVerify > 1 ? 's' : ''} waiting for verification`,
      subtitle: 'Finished by staff, needs approval',
      to: '/app/tasks',
    },
    maintenancePending > 0 && {
      id: 'repair',
      icon: Wrench,
      iconBg: 'bg-red-50 text-red-600',
      title: `${maintenancePending} maintenance request${maintenancePending > 1 ? 's' : ''} pending`,
      subtitle: 'Repairs not started yet',
      to: '/app/maintenance',
    },
    stockAlertCount > 0 && {
      id: 'stock',
      icon: Boxes,
      iconBg: 'bg-amber-50 text-amber-600',
      title: `${stockAlertCount} item${stockAlertCount > 1 ? 's' : ''} low on stock`,
      subtitle:
        stockItems
          .slice(0, 3)
          .map((s) => s.name || s.itemName || s.item?.name)
          .filter(Boolean)
          .join(', ') || 'Restock soon',
      to: '/app/stock',
    },
    staff.hkUnavailable > 0 && {
      id: 'staff',
      icon: Users,
      iconBg: 'bg-surface-muted text-text-secondary',
      title: `${staff.hkUnavailable} housekeeper${staff.hkUnavailable > 1 ? 's' : ''} busy or away`,
      subtitle: 'Not available for new rooms',
      to: isOwner ? '/app/users' : '/app/profile',
    },
  ].filter(Boolean)


  const kpis = [
    { label: 'Total rooms', value: roomBreakdown.total, hint: `${readyPct}% ready`, icon: BedDouble, iconBg: 'bg-blue-50 text-blue-600', wave: ['#dbeafe', '#93c5fd'], to: '/app/rooms' },
    { label: 'Ready for guests', value: readyRooms, hint: 'Ready or available', icon: CheckCircle2, iconBg: 'bg-emerald-50 text-emerald-600', wave: ['#d1fae5', '#6ee7b7'], to: '/app/rooms' },
    { label: 'Being cleaned', value: cleaningRooms, hint: `${inspectionPending} awaiting inspection`, icon: Paintbrush, iconBg: 'bg-amber-50 text-amber-600', wave: ['#fef3c7', '#fcd34d'], to: '/app/rooms' },
    { label: 'Maintenance', value: maintenancePending, hint: 'Pending requests', icon: Wrench, iconBg: 'bg-rose-50 text-rose-500', wave: ['#ffe4e6', '#fda4af'], to: '/app/maintenance' },
  ]

  return (
    <div className="space-y-3">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-sm transition-all hover:shadow-md sm:p-5"
            >
              <div className="relative z-10 flex items-center gap-3.5">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${kpi.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-text-secondary">{kpi.label}</div>
                  {isLoading ? (
                    <Skeleton className="mt-1 h-7 w-12" />
                  ) : (
                    <div className="mt-0.5 text-2xl font-bold tabular-nums text-text-primary">{kpi.value}</div>
                  )}
                  <div className="truncate text-[11px] text-text-secondary">{kpi.hint}</div>
                </div>
              </div>
              <svg viewBox="0 0 200 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 w-full">
                <path d="M0,26 C35,10 70,34 115,18 C150,6 175,22 200,14 L200,40 L0,40 Z" fill={kpi.wave[0]} fillOpacity="0.65" />
                <path d="M0,26 C35,10 70,34 115,18 C150,6 175,22 200,14" fill="none" stroke={kpi.wave[1]} strokeWidth="1.5" strokeOpacity="0.7" />
              </svg>
            </Link>
          )
        })}
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Today's operations */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-text-primary" />
              <h2 className="text-sm font-bold text-text-primary sm:text-base">Today&apos;s Operations</h2>
            </div>
            <Link to="/app/tasks" className="flex items-center gap-1 text-xs font-semibold text-primary hover:opacity-80">
              Tasks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="my-2 flex items-center justify-between gap-4">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center" title={`${readyRooms} of ${roomBreakdown.total} rooms ready`}>
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f1f5f9" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(readyPct / 100) * 251.2} 251.2`}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold tabular-nums text-text-primary">{readyPct}%</span>
                <span className="text-[11px] font-medium text-text-secondary">Rooms ready</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5">
              {[
                { icon: CheckCircle2, color: 'text-emerald-600', value: readyRooms, label: 'Rooms ready' },
                { icon: Clock, color: 'text-amber-500', value: tasksInProgress, label: 'Tasks in progress' },
                { icon: Circle, color: 'text-text-secondary', value: tasksPending, label: 'Tasks pending' },
                { icon: ShieldCheck, color: 'text-blue-600', value: tasksToVerify, label: 'To verify' },
              ].map(({ icon: Icon, color, value, label }) => (
                <div key={label} className="flex items-center gap-2.5 text-xs sm:text-sm">
                  <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                  <span className="font-bold tabular-nums text-text-primary">{value}</span>
                  <span className="text-text-secondary">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${readyPct}%` }} />
          </div>
        </div>

        {/* Room status */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-text-primary" />
            <h2 className="text-sm font-bold text-text-primary sm:text-base">Room Status</h2>
          </div>

          <div className="flex items-center justify-between gap-4">
            <DonutChart segments={roomBreakdown.list} total={roomBreakdown.total} />
            <div className="flex-1 space-y-2">
              {roomBreakdown.list.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate('/app/rooms')}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors hover:bg-surface-muted sm:text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="font-medium text-text-secondary">{item.label}</span>
                  </div>
                  <span className="font-bold tabular-nums text-text-primary">{item.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4">
          <div className="mb-4 flex items-center gap-2">
            <Zap className="h-4 w-4 text-text-primary" />
            <h2 className="text-sm font-bold text-text-primary sm:text-base">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map(({ to, icon: Icon, label, tone = 'blue' }) => {
              const { cls, ic } = QUICK_TONES[tone] || QUICK_TONES.blue
              return (
              <Link
                key={label}
                to={to}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center transition-colors ${cls}`}
              >
                <Icon className={`h-6 w-6 ${ic}`} />
                <span className="text-xs font-semibold text-text-primary">{label}</span>
              </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* Needs attention */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-500" />
            <h2 className="text-sm font-bold text-text-primary sm:text-base">Needs attention</h2>
          </div>
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            {attentionItems.length}
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
        ) : attentionItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {attentionItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                    item.cta
                      ? 'border-amber-200/80 bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-500/10'
                      : 'border-border bg-surface-muted/60 hover:bg-surface-muted/70'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-text-primary sm:text-sm">{item.title}</div>
                      <div className="truncate text-[11px] text-text-secondary">{item.subtitle}</div>
                    </div>
                  </div>
                  {item.cta ? (
                    <span className="shrink-0 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white">{item.cta}</span>
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-text-secondary" />
                  )}
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="py-4 text-center text-xs text-text-secondary sm:text-sm">All caught up! Nothing needs attention.</div>
        )}
      </div>

      {/* Bottom row: staff + task / maintenance breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Staff overview */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-text-primary" />
              <h2 className="text-sm font-bold text-text-primary sm:text-base">Staff Overview</h2>
            </div>
            <span className="text-xs text-text-secondary">
              <span className="font-semibold text-emerald-600">{staff.available}</span> of {staff.total} available
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 rounded-lg" />
              <Skeleton className="h-10 rounded-lg" />
              <Skeleton className="h-10 rounded-lg" />
            </div>
          ) : staff.list.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-secondary">No staff data.</p>
          ) : (
            <ul className="space-y-3">
              {staff.list.map((r) => {
                const pct = r.total ? (r.available / r.total) * 100 : 0
                return (
                  <li key={r.role}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-text-primary">{STAFF_ROLE_LABELS[r.role] || humanize(r.role)}</span>
                      <span className="text-xs tabular-nums text-text-secondary">
                        <span className="font-semibold text-emerald-600">{r.available}</span> available
                        {r.busy > 0 && (
                          <>
                            {' · '}
                            <span className="font-semibold text-amber-600">{r.busy}</span> busy
                          </>
                        )}
                      </span>
                    </div>
                    <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-amber-200 dark:bg-amber-500/30">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {staff.list.length > 0 && (
            <div className="mt-4 flex items-center gap-4 text-[11px] text-text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-300" /> Busy / away
              </span>
            </div>
          )}
        </div>

        {/* Tasks & maintenance by status */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-2 lg:col-span-7">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-text-primary" />
              <h2 className="text-sm font-bold text-text-primary">Tasks by status</h2>
            </div>
            {isLoading ? <Skeleton className="h-24 rounded-lg" /> : <BarList items={byStatusItems(tasksByStatus, '/app/tasks')} emptyLabel="No tasks" />}
          </div>
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Wrench className="h-4 w-4 text-text-primary" />
              <h2 className="text-sm font-bold text-text-primary">Maintenance by status</h2>
            </div>
            {isLoading ? (
              <Skeleton className="h-24 rounded-lg" />
            ) : (
              <BarList items={byStatusItems(maintenance.byStatus, '/app/maintenance')} emptyLabel="No maintenance requests" />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
