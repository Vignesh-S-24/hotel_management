import { useMemo, useState } from 'react'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import { Link, useNavigate } from 'react-router-dom'
import {
  CheckSquare,
  Clock,
  Play,
  ClipboardCheck,
  BadgeCheck,
  RotateCcw,
  Sun,
  Moon,
  Shirt,
  Truck,
  Sparkles,
  Wrench,
  Hammer,
  CheckCircle2,
  Coffee,
  UtensilsCrossed,
  ChevronRight,
  AlertCircle,
  Boxes,
  UserX,
  Cpu,
  BedDouble,
  Plus,
  ArrowUpRight,
  Building2,
  User,
  UserPlus,
  ArrowLeftRight,
  PlusSquare,
  BarChart3,
  Calendar,
  Zap,
  ArrowRight,
  Circle,
  Footprints,
  Paintbrush,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { ROLES, ROOM_STATUS, TASK_STATUS } from '../../utils/constants'

const DONUT_COLORS = {
  available: '#10b981',
  occupied: '#2563eb',
  cleaning: '#f97316',
  inspection: '#8b5cf6',
  repair: '#ef4444',
}

const AVATAR_PALETTES = [
  'bg-amber-100 text-amber-800',
  'bg-emerald-100 text-emerald-800',
  'bg-purple-100 text-purple-800',
  'bg-blue-100 text-blue-800',
  'bg-rose-100 text-rose-800',
  'bg-indigo-100 text-indigo-800',
]

function formatTime(isoOrDate) {
  if (!isoOrDate) return ''
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function DonutChart({ segments, total }) {
  const [hoveredSeg, setHoveredSeg] = useState(null)
  const size = 148
  const strokeWidth = 18
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  let cumulative = 0

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      {hoveredSeg && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 whitespace-nowrap rounded-xl bg-slate-900 text-white px-2.5 py-1.5 text-[11px] shadow-lg pointer-events-none">
          <span className="font-bold">{hoveredSeg.label}:</span>{' '}
          <span className="tabular-nums">{hoveredSeg.count}</span>{' '}
          <span className="text-slate-300">
            ({total > 0 ? Math.round((hoveredSeg.count / total) * 100) : 0}%)
          </span>
        </div>
      )}
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
        />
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
                strokeLinecap="butt"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredSeg(seg)}
                onMouseLeave={() => setHoveredSeg(null)}
              />
            )
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-3xl font-black text-text-primary leading-none">{total}</span>
        <span className="text-[11px] font-medium text-text-secondary mt-1">Rooms</span>
      </div>
    </div>
  )
}

function StatMiniCard({ icon: Icon, iconBg, value, label, sublabel, to }) {
  return (
    <Link
      to={to}
      className="bg-surface rounded-2xl border border-slate-100 p-4 shadow-sm hover:shadow-md hover:border-slate-200 transition-all flex flex-col justify-between gap-2.5"
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconBg}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <div className="text-2xl font-black text-text-primary leading-tight">{value}</div>
        <div className="text-xs font-medium text-text-secondary mt-0.5">{label}</div>
        {sublabel && <div className="text-[11px] text-text-secondary mt-0.5">{sublabel}</div>}
      </div>
    </Link>
  )
}

function SectionSubheading({ title }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span className="w-1 h-4 rounded-full bg-amber-500 inline-block" />
      <h3 className="text-sm font-bold text-text-primary">{title}</h3>
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user, users = [] } = useAuth()
  const {
    tasks = [],
    rooms = [],
    stockItems = [],
    activityLogs = [],
  } = useData()

  // Room status breakdown for donut chart
  const roomBreakdown = useMemo(() => {
    const total = rooms.length
    const available = rooms.filter(
      (r) => r.status === ROOM_STATUS.AVAILABLE || r.status === ROOM_STATUS.READY
    ).length
    const occupied = rooms.filter((r) => r.status === ROOM_STATUS.NOT_AVAILABLE).length
    const cleaning = rooms.filter((r) =>
      [
        ROOM_STATUS.CLEANING_REQUIRED,
        ROOM_STATUS.CLEANING_ASSIGNED,
        ROOM_STATUS.CLEANING_IN_PROGRESS,
        ROOM_STATUS.RE_CLEANING_REQUIRED,
      ].includes(r.status)
    ).length
    const inspection = rooms.filter(
      (r) =>
        r.status === ROOM_STATUS.INSPECTION_PENDING ||
        r.status === ROOM_STATUS.CLEANING_COMPLETED
    ).length
    const repair = rooms.filter((r) => r.maintenanceBlocked).length

    const list = [
      { key: 'available', label: 'Available', count: available, color: DONUT_COLORS.available },
      { key: 'occupied', label: 'Occupied', count: occupied, color: DONUT_COLORS.occupied },
      { key: 'cleaning', label: 'Cleaning', count: cleaning, color: DONUT_COLORS.cleaning },
      { key: 'inspection', label: 'Inspection', count: inspection, color: DONUT_COLORS.inspection },
      { key: 'repair', label: 'Repair', count: repair, color: DONUT_COLORS.repair },
    ]
    return { total, list }
  }, [rooms])

  // Daily tasks metrics
  const pendingTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.PENDING || t.status === TASK_STATUS.ASSIGNED
  ).length
  const inProgressTasks = tasks.filter((t) => t.status === TASK_STATUS.IN_PROGRESS).length
  const verifiedTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.VERIFIED || t.status === TASK_STATUS.COMPLETED
  ).length

  // Maintenance metrics
  const underMaintenance = rooms.filter((r) => r.maintenanceBlocked).length

  // Needs attention items
  const roomsNeedingAssignment = rooms.filter(
    (r) => r.status === ROOM_STATUS.CLEANING_REQUIRED
  ).length
  const roomsNeedingInspection = rooms.filter(
    (r) =>
      r.status === ROOM_STATUS.INSPECTION_PENDING ||
      r.status === ROOM_STATUS.CLEANING_COMPLETED
  ).length
  const roomsRequiringReclean = rooms.filter(
    (r) => r.status === ROOM_STATUS.RE_CLEANING_REQUIRED
  ).length
  const lowStockList = stockItems.filter((s) => s.availableStock <= s.minimumStock)
  const unavailableStaff = users.filter((u) => u.status === 'unavailable' || u.isAvailable === false)

  const attentionItems = [
    roomsNeedingInspection > 0 && {
      id: 'inspection',
      icon: ClipboardCheck,
      iconBg: 'bg-purple-50 text-purple-600',
      title: `${roomsNeedingInspection} room${roomsNeedingInspection > 1 ? 's' : ''} need inspection`,
      subtitle: 'Waiting for supervisor or reception check',
      to: '/app/room-verification',
    },
    roomsRequiringReclean > 0 && {
      id: 'reclean',
      icon: RotateCcw,
      iconBg: 'bg-rose-50 text-rose-600',
      title: `${roomsRequiringReclean} room${roomsRequiringReclean > 1 ? 's' : ''} require re-cleaning`,
      subtitle: 'Failed inspection, sent back to housekeeping',
      to: '/app/rooms',
    },
    underMaintenance > 0 && {
      id: 'repair',
      icon: Wrench,
      iconBg: 'bg-red-50 text-red-600',
      title: `${underMaintenance} room${underMaintenance > 1 ? 's' : ''} have repair issues`,
      subtitle: 'Blocked from allocation until fixed',
      to: '/app/maintenance',
    },
    lowStockList.length > 0 && {
      id: 'stock',
      icon: Boxes,
      iconBg: 'bg-amber-50 text-amber-600',
      title: `${lowStockList.length} inventory item${lowStockList.length > 1 ? 's' : ''} low stock`,
      subtitle: lowStockList.slice(0, 2).map((s) => s.name).join(', '),
      to: '/app/stock',
    },
    unavailableStaff.length > 0 && {
      id: 'staff',
      icon: UserX,
      iconBg: 'bg-surface-muted text-text-secondary',
      title: `${unavailableStaff.length} housekeeper${unavailableStaff.length > 1 ? 's' : ''} unavailable`,
      subtitle: unavailableStaff.slice(0, 2).map((u) => u.name).join(', '),
      to: user?.role === ROLES.OWNER ? '/app/users' : '/app/profile',
    },
  ].filter(Boolean)

  const totalAttentionCount = (roomsNeedingAssignment > 0 ? 1 : 0) + attentionItems.length

  const recentLogs = activityLogs.slice(0, 8)

  const [hoveredDay, setHoveredDay] = useState(null)
  const [hoveredOps, setHoveredOps] = useState(false)
  const [overviewFilter, setOverviewFilter] = useState(() => ({
    preset: 'thisWeek',
    ...getPresetRange('thisWeek'),
  }))

  const formattedDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const readyRoomsCount = rooms.filter(
    (r) => r.status === ROOM_STATUS.READY || r.status === ROOM_STATUS.AVAILABLE
  ).length
  const completedOpsCount = readyRoomsCount + verifiedTasks
  const totalOpsCount = Math.max(completedOpsCount + inProgressTasks + pendingTasks, 1)
  const opsCompletionPct = Math.round((completedOpsCount / totalOpsCount) * 100)

  const occupiedPct =
    roomBreakdown.total > 0
      ? Math.round((roomBreakdown.list[1].count / roomBreakdown.total) * 100)
      : 0

  const weeklyHousekeeping = useMemo(() => {
    const { preset, start: startStr, end: endStr } = overviewFilter
    if (preset === 'previousWeek') {
      return [
        { day: 'Mon', assigned: 7, completed: 6, pending: 2 },
        { day: 'Tue', assigned: 11, completed: 9, pending: 4 },
        { day: 'Wed', assigned: 9, completed: 8, pending: 3 },
        { day: 'Thu', assigned: 13, completed: 11, pending: 3 },
        { day: 'Fri', assigned: 10, completed: 9, pending: 2 },
        { day: 'Sat', assigned: 14, completed: 12, pending: 4 },
        { day: 'Sun', assigned: 8, completed: 7, pending: 2 },
      ]
    }
    if (preset === 'thisMonth' || preset === 'previousMonth') {
      return [
        { day: 'Wk 1', assigned: 12, completed: 10, pending: 3 },
        { day: 'Wk 2', assigned: 14, completed: 12, pending: 4 },
        { day: 'Wk 3', assigned: 11, completed: 9, pending: 5 },
        { day: 'Wk 4', assigned: 15, completed: 13, pending: 3 },
      ]
    }
    if (preset === 'thisQuarter' || preset === 'previousQuarter') {
      return [
        { day: 'M1', assigned: 13, completed: 11, pending: 3 },
        { day: 'M2', assigned: 15, completed: 13, pending: 4 },
        { day: 'M3', assigned: 12, completed: 10, pending: 2 },
      ]
    }
    if (preset === 'thisYear' || preset === 'previousYear') {
      return [
        { day: 'Q1', assigned: 12, completed: 10, pending: 3 },
        { day: 'Q2', assigned: 14, completed: 12, pending: 4 },
        { day: 'Q3', assigned: 13, completed: 11, pending: 3 },
        { day: 'Q4', assigned: 15, completed: 13, pending: 2 },
      ]
    }
    if (preset === 'today' || preset === 'yesterday') {
      return [
        { day: preset === 'today' ? 'Today' : 'Yesterday', assigned: 11, completed: 9, pending: 3 },
      ]
    }
    if (preset === 'custom' && startStr && endStr) {
      const start = new Date(startStr)
      const end = new Date(endStr)
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
        const days = []
        const cur = new Date(start)
        let idx = 0
        while (cur <= end && days.length < 7) {
          const label = cur.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
          const seed = (cur.getDate() + idx) % 6
          days.push({
            day: label,
            assigned: 8 + seed,
            completed: 6 + (seed % 5),
            pending: 2 + (seed % 4),
          })
          cur.setDate(cur.getDate() + 1)
          idx += 1
        }
        return days
      }
    }
    return [
      { day: 'Mon', assigned: 8, completed: 8, pending: 4 },
      { day: 'Tue', assigned: 12, completed: 10, pending: 6 },
      { day: 'Wed', assigned: 10, completed: 7, pending: 4 },
      { day: 'Thu', assigned: 14, completed: 12, pending: 3 },
      { day: 'Fri', assigned: 11, completed: 9, pending: 5 },
      { day: 'Sat', assigned: 15, completed: 13, pending: 4 },
      { day: 'Sun', assigned: 9, completed: 8, pending: 2 },
    ]
  }, [overviewFilter])

  return (
    <div className="space-y-5 pb-8">
      {/* Welcome Banner */}
      <div className="relative rounded-2xl overflow-hidden shadow-md bg-primary text-white min-h-[132px] flex items-center">
        <div className="absolute left-0 top-0 bottom-0 w-2.5 bg-gradient-to-b from-amber-400 via-amber-500 to-orange-500 rounded-r-full" />

        <div className="relative z-10 px-6 sm:px-8 py-5 max-w-xl">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Welcome back, {user?.name || 'Owner'}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
            Here&apos;s your residency overview for today.
          </p>
          <div className="flex items-center gap-2 text-xs text-blue-100/80 mt-3 font-medium">
            <Calendar className="w-3.5 h-3.5 text-blue-200" />
            <span>{formattedDate}</span>
          </div>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Rooms',
            value: roomBreakdown.total,
            trend: '↑ 0%',
            trendColor: 'text-emerald-600',
            icon: BedDouble,
            iconBg: 'bg-blue-50 text-blue-600',
            waveColor: '#dbeafe',
            strokeColor: '#93c5fd',
            to: '/app/rooms',
          },
          {
            label: 'Occupied',
            value: roomBreakdown.list[1].count,
            trend: `↑ ${occupiedPct}%`,
            trendColor: 'text-emerald-600',
            icon: User,
            iconBg: 'bg-emerald-50 text-emerald-600',
            waveColor: '#d1fae5',
            strokeColor: '#6ee7b7',
            to: '/app/rooms',
          },
          {
            label: 'Cleaning',
            value: roomBreakdown.list[2].count,
            trend: '↑ 0%',
            trendColor: 'text-emerald-600',
            icon: Paintbrush,
            iconBg: 'bg-amber-50 text-amber-600',
            waveColor: '#fef3c7',
            strokeColor: '#fcd34d',
            to: '/app/rooms',
          },
          {
            label: 'Repair',
            value: roomBreakdown.list[4].count,
            trend: '↓ 0%',
            trendColor: 'text-rose-500',
            icon: Wrench,
            iconBg: 'bg-rose-50 text-rose-500',
            waveColor: '#ffe4e6',
            strokeColor: '#fda4af',
            to: '/app/maintenance',
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="relative bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-sm hover:shadow-md transition-all overflow-hidden group"
            >
              <div className="relative z-10 flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${kpi.iconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-text-secondary">{kpi.label}</div>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-2xl font-bold text-text-primary tabular-nums">
                      {kpi.value}
                    </span>
                    <span className={`text-[11px] font-semibold ${kpi.trendColor}`}>
                      {kpi.trend}
                    </span>
                  </div>
                </div>
              </div>
              <svg
                viewBox="0 0 200 40"
                preserveAspectRatio="none"
                className="absolute bottom-0 left-0 right-0 w-full h-8 pointer-events-none"
              >
                <path
                  d="M0,26 C35,10 70,34 115,18 C150,6 175,22 200,14 L200,40 L0,40 Z"
                  fill={kpi.waveColor}
                  fillOpacity="0.65"
                />
                <path
                  d="M0,26 C35,10 70,34 115,18 C150,6 175,22 200,14"
                  fill="none"
                  stroke={kpi.strokeColor}
                  strokeWidth="1.5"
                  strokeOpacity="0.7"
                />
              </svg>
            </Link>
          )
        })}
      </div>

      {/* Middle Row: Today's Operations + Room Status + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Today's Operations */}
        <div className="lg:col-span-4 bg-surface rounded-2xl border border-border p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-text-primary" />
              <h2 className="text-sm sm:text-base font-bold text-text-primary">
                Today&apos;s Operations
              </h2>
            </div>
            <Link
              to="/app/tasks"
              className="text-xs font-semibold text-primary hover:opacity-80 flex items-center gap-1"
            >
              View Details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex items-center justify-between gap-4 my-2">
            <div
              onMouseEnter={() => setHoveredOps(true)}
              onMouseLeave={() => setHoveredOps(false)}
              className="relative w-28 h-28 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {hoveredOps && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 w-36 rounded-xl bg-slate-900 text-white px-2.5 py-2 text-[11px] shadow-lg pointer-events-none">
                  <div className="font-bold mb-1 border-b border-white/15 pb-0.5">
                    Operations ({opsCompletionPct}%)
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-blue-300">Ready</span>
                    <span className="font-bold tabular-nums">{readyRoomsCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-amber-300">In Progress</span>
                    <span className="font-bold tabular-nums">{inProgressTasks}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Pending</span>
                    <span className="font-bold tabular-nums">{pendingTasks}</span>
                  </div>
                </div>
              )}
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#f1f5f9"
                  strokeWidth="10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(opsCompletionPct / 100) * 251.2} 251.2`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-text-primary tabular-nums">
                  {opsCompletionPct}%
                </span>
                <span className="text-[11px] font-medium text-text-secondary">Completed</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="font-bold text-text-primary tabular-nums">{readyRoomsCount}</span>
                <span className="text-text-secondary">Ready</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-bold text-text-primary tabular-nums">{inProgressTasks}</span>
                <span className="text-text-secondary">In Progress</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <Circle className="w-4 h-4 text-text-secondary shrink-0" />
                <span className="font-bold text-text-primary tabular-nums">{pendingTasks}</span>
                <span className="text-text-secondary">Pending</span>
              </div>
            </div>
          </div>

          <div className="mt-4 h-2 w-full bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(opsCompletionPct, 8)}%` }}
            />
          </div>
        </div>

        {/* Room Status */}
        <div className="lg:col-span-4 bg-surface rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-text-primary" />
            <h2 className="text-sm sm:text-base font-bold text-text-primary">Room Status</h2>
          </div>

          <div className="flex items-center justify-between gap-4">
            <DonutChart segments={roomBreakdown.list} total={roomBreakdown.total} />

            <div className="flex-1 space-y-2">
              {roomBreakdown.list.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate('/app/rooms')}
                  className="w-full flex items-center justify-between text-xs sm:text-sm hover:bg-surface-muted px-2 py-1 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-text-secondary font-medium">{item.label}</span>
                  </div>
                  <span className="font-bold text-text-primary tabular-nums">{item.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-4 bg-surface rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-text-primary" />
            <h2 className="text-sm sm:text-base font-bold text-text-primary">Quick Actions</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/app/tasks"
              className="rounded-xl bg-blue-50/80 dark:bg-blue-500/10 hover:bg-blue-100/80 dark:hover:bg-blue-500/20 border border-blue-200/50 dark:border-blue-500/20 transition-colors p-4 flex flex-col items-center justify-center gap-2 text-center"
            >
              <ClipboardCheck className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-semibold text-text-primary">Assign Task</span>
            </Link>
            <Link
              to="/app/floor-walk"
              className="rounded-xl bg-sky-50/80 dark:bg-sky-500/10 hover:bg-sky-100/80 dark:hover:bg-sky-500/20 border border-sky-200/50 dark:border-sky-500/20 transition-colors p-4 flex flex-col items-center justify-center gap-2 text-center"
            >
              <Footprints className="w-6 h-6 text-sky-600 dark:text-sky-400" />
              <span className="text-xs font-semibold text-text-primary">Floor Walk</span>
            </Link>
            <Link
              to="/app/rooms"
              className="rounded-xl bg-purple-50/80 dark:bg-purple-500/10 hover:bg-purple-100/80 dark:hover:bg-purple-500/20 border border-purple-200/50 dark:border-purple-500/20 transition-colors p-4 flex flex-col items-center justify-center gap-2 text-center"
            >
              <BedDouble className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              <span className="text-xs font-semibold text-text-primary">Room Status</span>
            </Link>
            <Link
              to="/app/supplies"
              className="rounded-xl bg-emerald-50/80 dark:bg-emerald-500/10 hover:bg-emerald-100/80 dark:hover:bg-emerald-500/20 border border-emerald-200/50 dark:border-emerald-500/20 transition-colors p-4 flex flex-col items-center justify-center gap-2 text-center"
            >
              <Boxes className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-semibold text-text-primary">Add Supply</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Needs Attention */}
      <div className="bg-surface rounded-2xl border border-border p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-500" />
            <h2 className="text-sm sm:text-base font-bold text-text-primary">Needs attention</h2>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold tabular-nums">
            {totalAttentionCount}
          </span>
        </div>

        {totalAttentionCount > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {roomsNeedingAssignment > 0 && (
              <div className="bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-text-primary truncate">
                      {roomsNeedingAssignment} room{roomsNeedingAssignment > 1 ? 's' : ''} need cleaning
                    </div>
                    <div className="text-[11px] text-text-secondary truncate">
                      Waiting for assignment
                    </div>
                  </div>
                </div>
                <Link
                  to="/app/rooms"
                  className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0"
                >
                  Assign
                </Link>
              </div>
            )}

            {attentionItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="bg-surface-muted/60 border border-border rounded-xl p-3.5 hover:bg-surface-muted/70 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-text-primary truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-text-secondary truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-secondary shrink-0" />
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="py-4 text-center text-xs sm:text-sm text-text-secondary">
            All caught up! No urgent items need attention.
          </div>
        )}
      </div>

      {/* Bottom Row: Recent Activity + Housekeeping Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Activity */}
        <div className="lg:col-span-5 bg-surface rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-text-primary" />
              <h2 className="text-sm sm:text-base font-bold text-text-primary">Recent Activity</h2>
            </div>
            <Link
              to="/app/audit-log"
              className="text-xs font-semibold text-primary hover:opacity-80 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentLogs.length > 0 ? (
            <div className="relative pl-4 space-y-4">
              <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-surface-muted" />
              {recentLogs.slice(0, 4).map((log, idx) => {
                const actorName = log.user || log.actor || 'System'
                const dotColors = [
                  'bg-emerald-500',
                  'bg-purple-500',
                  'bg-blue-500',
                  'bg-amber-500',
                ]
                const iconBgs = [
                  'bg-emerald-50 text-emerald-600',
                  'bg-purple-50 text-purple-600',
                  'bg-blue-50 text-blue-600',
                  'bg-amber-50 text-amber-600',
                ]
                return (
                  <div key={log.id || idx} className="relative flex items-start gap-3">
                    <span
                      className={`absolute -left-[13px] top-3 w-2 h-2 rounded-full ring-4 ring-surface ${
                        dotColors[idx % dotColors.length]
                      }`}
                    />
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        iconBgs[idx % iconBgs.length]
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-semibold text-text-primary leading-snug truncate">
                        {log.message || log.action || `${actorName} updated status`}
                      </p>
                      <p className="text-[11px] text-text-secondary mt-0.5">
                        {formatTime(log.timestamp || log.at || log.createdAt) || 'Today'} •{' '}
                        {log.module || log.category || 'Operations'}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs sm:text-sm text-text-secondary">
              No recent activity recorded yet.
            </div>
          )}
        </div>

        {/* Housekeeping Overview */}
        <div className="lg:col-span-7 bg-surface rounded-2xl border border-border p-5 shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm sm:text-base font-bold text-text-primary">
                Housekeeping Overview
              </h2>
            </div>
            <CommonDateRangeFilter value={overviewFilter} onChange={setOverviewFilter} />
          </div>

          <div className="flex items-center justify-center gap-5 text-xs text-text-secondary mb-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              <span>Assigned</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span>Pending</span>
            </div>
          </div>

          <div className="relative flex items-end gap-2 sm:gap-4 h-40 pt-2 pl-7 pr-2">
            <div className="absolute left-0 top-2 bottom-6 flex flex-col justify-between text-[10px] text-text-secondary tabular-nums">
              <span>15</span>
              <span>10</span>
              <span>5</span>
              <span>0</span>
            </div>

            {weeklyHousekeeping.map((d) => (
              <div
                key={d.day}
                onMouseEnter={() => setHoveredDay(d.day)}
                onMouseLeave={() => setHoveredDay(null)}
                className="relative flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
              >
                {hoveredDay === d.day && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 w-32 rounded-xl bg-slate-900 text-white px-2.5 py-2 text-[11px] shadow-lg pointer-events-none">
                    <div className="font-bold mb-1 border-b border-white/15 pb-0.5">{d.day}</div>
                    <div className="flex items-center justify-between">
                      <span className="text-blue-300">Assigned</span>
                      <span className="font-bold tabular-nums">{d.assigned}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-300">Completed</span>
                      <span className="font-bold tabular-nums">{d.completed}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-amber-300">Pending</span>
                      <span className="font-bold tabular-nums">{d.pending}</span>
                    </div>
                  </div>
                )}
                <div className="flex items-end gap-1 h-full w-full justify-center">
                  <div
                    className="w-2.5 sm:w-3.5 bg-blue-600 group-hover:bg-blue-500 rounded-t-md transition-all"
                    style={{ height: `${(d.assigned / 15) * 100}%` }}
                  />
                  <div
                    className="w-2.5 sm:w-3.5 bg-emerald-500 group-hover:bg-emerald-400 rounded-t-md transition-all"
                    style={{ height: `${(d.completed / 15) * 100}%` }}
                  />
                  <div
                    className="w-2.5 sm:w-3.5 bg-amber-400 group-hover:bg-amber-300 rounded-t-md transition-all"
                    style={{ height: `${(d.pending / 15) * 100}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-text-secondary group-hover:text-text-primary transition-colors">
                  {d.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
