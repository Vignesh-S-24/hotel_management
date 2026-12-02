import { useMemo } from 'react'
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

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 0 || !parts[0]) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function formatTime(isoOrDate) {
  if (!isoOrDate) return ''
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function DonutChart({ segments, total }) {
  const size = 148
  const strokeWidth = 18
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  let cumulative = 0

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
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
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            )
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-3xl font-black text-slate-900 leading-none">{total}</span>
        <span className="text-[11px] font-medium text-slate-500 mt-1">Total Rooms</span>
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
        <div className="text-2xl font-black text-slate-900 leading-tight">{value}</div>
        <div className="text-xs font-medium text-slate-500 mt-0.5">{label}</div>
        {sublabel && <div className="text-[11px] text-slate-400 mt-0.5">{sublabel}</div>}
      </div>
    </Link>
  )
}

function SectionSubheading({ title }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span className="w-1 h-4 rounded-full bg-amber-500 inline-block" />
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user, users = [] } = useAuth()
  const {
    tasks = [],
    rooms = [],
    laundryItems = [],
    stockItems = [],
    floorInspections = [],
    activityLogs = [],
    maintenanceRequests = [],
    mealRecords = [],
    breakfastRecords = [],
    teaCoffeeRecords = [],
  } = useData()

  const todayStr = new Date().toISOString().split('T')[0]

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

  // Housekeepers on shift
  const housekeepers = useMemo(() => {
    const hkUsers = users.filter((u) => u.role === ROLES.HK)
    return hkUsers.map((hk, idx) => {
      const activeCount = tasks.filter(
        (t) =>
          t.assignedTo === hk.id &&
          [TASK_STATUS.ASSIGNED, TASK_STATUS.IN_PROGRESS].includes(t.status)
      ).length
      return {
        ...hk,
        initials: getInitials(hk.name),
        firstName: (hk.name || 'Staff').split(' ')[0],
        activeCount,
        palette: AVATAR_PALETTES[idx % AVATAR_PALETTES.length],
        isBusy: activeCount > 0,
      }
    })
  }, [users, tasks])

  // Daily tasks metrics
  const totalTasks = tasks.length
  const pendingTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.PENDING || t.status === TASK_STATUS.ASSIGNED
  ).length
  const inProgressTasks = tasks.filter((t) => t.status === TASK_STATUS.IN_PROGRESS).length
  const verificationTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.VERIFICATION_PENDING
  ).length
  const verifiedTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.VERIFIED || t.status === TASK_STATUS.COMPLETED
  ).length
  const rejectedTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.REJECTED || t.status === TASK_STATUS.REWORK_REQUIRED
  ).length

  // Floor walk status
  const todayWalks = floorInspections.filter((f) => f.date === todayStr)
  const morningWalkDone = todayWalks.some(
    (f) => f.shift === 'morning' || f.type === 'morning' || f.timeOfDay === 'Morning'
  )
  const eveningWalkDone = todayWalks.some(
    (f) => f.shift === 'evening' || f.type === 'evening' || f.timeOfDay === 'Evening'
  )

  // Laundry metrics
  const dirtyLaundry = laundryItems.reduce((acc, i) => acc + Number(i.dirtyQty || 0), 0)
  const atLaundry = laundryItems.reduce(
    (acc, i) => acc + Number(i.sentQty || i.atLaundryQty || 0),
    0
  )
  const freshLaundry = laundryItems.reduce((acc, i) => acc + Number(i.freshQty || 0), 0)

  // Maintenance metrics
  const underMaintenance = rooms.filter((r) => r.maintenanceBlocked).length
  const maintenancePending = maintenanceRequests.filter(
    (m) => m.status === 'PENDING' || m.status === 'IN_PROGRESS'
  ).length
  const maintenanceDone = maintenanceRequests.filter(
    (m) => m.status === 'COMPLETED' || m.status === 'RESOLVED'
  ).length

  // Meals & Tea/Coffee
  const todayAllMeals =
    mealRecords && mealRecords.length > 0
      ? mealRecords
      : (breakfastRecords || []).map((b) => ({ ...b, mealType: 'Breakfast' }))
  const todayMealsCount = todayAllMeals
    .filter((m) => m.date === todayStr)
    .reduce((sum, m) => sum + Number(m.customersServed || 0), 0)
  const todayTeaCoffeeCount = teaCoffeeRecords
    .filter((t) => t.date === todayStr)
    .reduce((sum, t) => sum + Number(t.teaCount || 0) + Number(t.coffeeCount || 0), 0)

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
      iconBg: 'bg-slate-100 text-slate-600',
      title: `${unavailableStaff.length} housekeeper${unavailableStaff.length > 1 ? 's' : ''} unavailable`,
      subtitle: unavailableStaff.slice(0, 2).map((u) => u.name).join(', '),
      to: user?.role === ROLES.OWNER ? '/app/users' : '/app/profile',
    },
  ].filter(Boolean)

  const totalAttentionCount = (roomsNeedingAssignment > 0 ? 1 : 0) + attentionItems.length

  const recentLogs = activityLogs.slice(0, 8)

  return (
    <div className="space-y-4 pb-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary to-blue-700 text-white rounded-2xl px-5 py-3.5 sm:px-6 sm:py-4 shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-lg sm:text-xl font-black tracking-tight mb-0.5">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-xs sm:text-sm text-white/85 leading-snug">
            Centralized operations management for Thai Residency. Real-time visibility into daily floor walks, room turnaround, laundry logistics, supplies, and employee task verifications.
          </p>
        </div>
      </div>

      {/* Room KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {[
          {
            label: 'TOTAL ROOMS',
            value: roomBreakdown.total,
            sub: `${roomBreakdown.total > 0 ? Math.round((roomBreakdown.list[1].count / roomBreakdown.total) * 100) : 0}% occupied`,
            icon: Building2,
            iconBg: 'bg-slate-100 text-slate-700',
            to: '/app/rooms',
          },
          {
            label: 'OCCUPIED',
            value: roomBreakdown.list[1].count,
            icon: User,
            iconBg: 'bg-blue-50 text-blue-600',
            to: '/app/rooms',
          },
          {
            label: 'AVAILABLE',
            value: roomBreakdown.list[0].count,
            sub: `${rooms.filter((r) => r.status === ROOM_STATUS.READY).length} ready`,
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50 text-emerald-600',
            to: '/app/rooms',
          },
          {
            label: 'CLEANING',
            value: roomBreakdown.list[2].count,
            sub: `${roomsNeedingAssignment} unassigned`,
            icon: Sparkles,
            iconBg: 'bg-amber-50 text-amber-600',
            to: '/app/rooms',
          },
          {
            label: 'INSPECTION',
            value: roomBreakdown.list[3].count,
            icon: ClipboardCheck,
            iconBg: 'bg-purple-50 text-purple-600',
            to: '/app/room-verification',
          },
          {
            label: 'REPAIR',
            value: roomBreakdown.list[4].count,
            icon: Wrench,
            iconBg: 'bg-rose-50 text-rose-600',
            to: '/app/maintenance',
          },
          {
            label: 'READY',
            value: rooms.filter((r) => r.status === ROOM_STATUS.READY).length,
            sub: 'Can be allocated',
            icon: BadgeCheck,
            iconBg: 'bg-teal-50 text-teal-600',
            to: '/app/rooms',
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div>
                <div className="text-xl font-black text-slate-900 leading-tight">{kpi.value}</div>
                <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mt-0.5">
                  {kpi.label}
                </div>
                {kpi.sub && <div className="text-[11px] text-slate-400 mt-0.5">{kpi.sub}</div>}
              </div>
            </Link>
          )
        })}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-2 px-0.5">Quick actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <Link
            to="/app/rooms"
            className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <BedDouble className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">Add Room</span>
          </Link>
          <Link
            to="/app/rooms"
            className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">Assign Housekeeper</span>
          </Link>
          <Link
            to="/app/tasks"
            className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">Reassign Task</span>
          </Link>
          <Link
            to="/app/rooms"
            className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">View Cleaning</span>
          </Link>
          <Link
            to="/app/stock"
            className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <PlusSquare className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">Add Inventory</span>
          </Link>
          <Link
            to="/app/reports"
            className="bg-surface rounded-xl border border-slate-100 p-3 shadow-sm hover:shadow-md transition-all flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">View Reports</span>
          </Link>
        </div>
      </div>

      {/* Top Grid: Room Status Overview + Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Room Status Overview Card */}
        <div className="lg:col-span-6 bg-surface rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Room status overview</h2>
            <button
              type="button"
              onClick={() => navigate('/app/rooms')}
              className="text-xs font-medium text-slate-400 hover:text-primary transition-colors"
            >
              Tap to filter
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <DonutChart segments={roomBreakdown.list} total={roomBreakdown.total} />

            <div className="flex-1 w-full space-y-2.5">
              {roomBreakdown.list.map((item) => {
                const pct =
                  roomBreakdown.total > 0
                    ? Math.round((item.count / roomBreakdown.total) * 100)
                    : 0
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate('/app/rooms')}
                    className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-2 py-1 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm text-slate-700 font-medium">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-4 tabular-nums">
                      <span className="text-sm font-bold text-slate-900">{item.count}</span>
                      <span className="text-xs text-slate-400 w-8 text-right">{pct}%</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Needs Attention */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Needs attention</h2>
            <span className="w-6 h-6 rounded-full bg-rose-50 text-rose-600 text-xs font-bold flex items-center justify-center">
              {totalAttentionCount}
            </span>
          </div>

          <div className="space-y-2.5">
            {roomsNeedingAssignment > 0 && (
              <div className="bg-orange-50/80 border border-orange-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {roomsNeedingAssignment} room{roomsNeedingAssignment > 1 ? 's' : ''} need cleaning assignment
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      Waiting for housekeeper assignment
                    </div>
                  </div>
                </div>
                <Link
                  to="/app/rooms"
                  className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0"
                >
                  Assign
                </Link>
              </div>
            )}

            {attentionItems.length > 0 ? (
              attentionItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    className="bg-surface border border-slate-100 rounded-2xl p-3.5 shadow-sm hover:shadow-md hover:border-slate-200 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">{item.title}</div>
                        <div className="text-xs text-slate-500 truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                )
              })
            ) : (
              roomsNeedingAssignment === 0 && (
                <div className="bg-surface border border-slate-100 rounded-2xl p-6 text-center text-sm text-slate-500">
                  All caught up! No urgent items need attention.
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Housekeepers on shift */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Housekeepers on shift</h2>
          <Link
            to={user?.role === ROLES.OWNER ? '/app/users' : '/app/profile'}
            className="text-xs font-semibold text-slate-500 hover:text-primary flex items-center gap-0.5"
          >
            Staff <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {housekeepers.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {housekeepers.map((hk) => (
              <div
                key={hk.id}
                className="bg-surface rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-col items-center text-center"
              >
                <div className="relative mb-2.5">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm ${hk.palette}`}
                  >
                    {hk.initials}
                  </div>
                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                      hk.isBusy ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                </div>
                <div className="text-sm font-bold text-slate-900 truncate w-full">{hk.firstName}</div>
                <div className="text-xs text-slate-400 mt-0.5">{hk.activeCount} active</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-surface rounded-2xl border border-slate-100 p-5 text-sm text-slate-500 text-center">
            No housekeeping staff found.
          </div>
        )}
      </div>

      {/* Operations Today */}
      <div className="space-y-3.5">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 px-0.5">Operations today</h2>

        {/* Daily tasks */}
        <div>
          <SectionSubheading title="Daily tasks" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <StatMiniCard
              icon={CheckSquare}
              iconBg="bg-slate-100 text-slate-700"
              value={totalTasks}
              label="Total tasks"
              to="/app/tasks"
            />
            <StatMiniCard
              icon={Clock}
              iconBg="bg-amber-50 text-amber-600"
              value={pendingTasks}
              label="Pending"
              to="/app/tasks"
            />
            <StatMiniCard
              icon={Play}
              iconBg="bg-blue-50 text-blue-600"
              value={inProgressTasks}
              label="In progress"
              to="/app/tasks"
            />
            <StatMiniCard
              icon={ClipboardCheck}
              iconBg="bg-purple-50 text-purple-600"
              value={verificationTasks}
              label="Verification"
              to="/app/task-verification"
            />
            <StatMiniCard
              icon={BadgeCheck}
              iconBg="bg-emerald-50 text-emerald-600"
              value={verifiedTasks}
              label="Verified"
              to="/app/tasks"
            />
            <StatMiniCard
              icon={RotateCcw}
              iconBg="bg-rose-50 text-rose-600"
              value={rejectedTasks}
              label="Rejected"
              to="/app/tasks"
            />
          </div>
        </div>

        {/* Floor walk & Breakfast / Tea */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <SectionSubheading title="Floor walk" />
            <div className="grid grid-cols-2 gap-3">
              <StatMiniCard
                icon={Sun}
                iconBg="bg-amber-50 text-amber-500"
                value={morningWalkDone ? 'Done' : 'Pending'}
                label="Morning walk"
                sublabel={morningWalkDone ? 'Completed today' : 'Morning pending'}
                to="/app/floor-walk"
              />
              <StatMiniCard
                icon={Moon}
                iconBg="bg-orange-50 text-orange-500"
                value={eveningWalkDone ? 'Done' : 'Pending'}
                label="Evening walk"
                sublabel={eveningWalkDone ? 'Completed today' : 'Evening pending'}
                to="/app/floor-walk"
              />
            </div>
          </div>

          <div>
            <SectionSubheading title="Breakfast & tea / coffee" />
            <div className="grid grid-cols-2 gap-3">
              <StatMiniCard
                icon={UtensilsCrossed}
                iconBg="bg-amber-50 text-amber-700"
                value={todayMealsCount}
                label="Meals served"
                sublabel="Today's total"
                to="/app/breakfast-tea"
              />
              <StatMiniCard
                icon={Coffee}
                iconBg="bg-yellow-50 text-yellow-700"
                value={todayTeaCoffeeCount}
                label="Tea & Coffee"
                sublabel="Cups served today"
                to="/app/breakfast-tea"
              />
            </div>
          </div>
        </div>

        {/* Laundry & Repair & Maintenance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <SectionSubheading title="Laundry" />
            <div className="grid grid-cols-3 gap-3">
              <StatMiniCard
                icon={Shirt}
                iconBg="bg-orange-50 text-orange-600"
                value={dirtyLaundry}
                label="Dirty"
                to="/app/laundry"
              />
              <StatMiniCard
                icon={Truck}
                iconBg="bg-blue-50 text-blue-600"
                value={atLaundry}
                label="At laundry"
                to="/app/laundry"
              />
              <StatMiniCard
                icon={Sparkles}
                iconBg="bg-emerald-50 text-emerald-600"
                value={freshLaundry}
                label="Fresh"
                to="/app/laundry"
              />
            </div>
          </div>

          <div>
            <SectionSubheading title="Repair & maintenance" />
            <div className="grid grid-cols-3 gap-3">
              <StatMiniCard
                icon={Hammer}
                iconBg="bg-rose-50 text-rose-600"
                value={underMaintenance}
                label="Under maintenance"
                to="/app/maintenance"
              />
              <StatMiniCard
                icon={Wrench}
                iconBg="bg-amber-50 text-amber-600"
                value={maintenancePending}
                label="Maintenance pending"
                to="/app/maintenance"
              />
              <StatMiniCard
                icon={CheckCircle2}
                iconBg="bg-emerald-50 text-emerald-600"
                value={maintenanceDone}
                label="Maintenance done"
                to="/app/maintenance"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Live Activity */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">Live activity</h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                LIVE
              </span>
            </div>
            <Link
              to="/app/reports"
              className="text-xs font-semibold text-slate-500 hover:text-primary flex items-center gap-0.5"
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-surface rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-100">
            {recentLogs.length > 0 ? (
              recentLogs.map((log, idx) => {
                const actorName = log.actorName || log.user || 'System'
                const isSystem = actorName.toLowerCase() === 'system'
                const palette = AVATAR_PALETTES[idx % AVATAR_PALETTES.length]
                return (
                  <div key={log.id || idx} className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {isSystem ? (
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                          <Cpu className="w-4 h-4" />
                        </div>
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${palette}`}
                        >
                          {getInitials(actorName)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800 leading-snug">
                          <span className="font-bold text-slate-900">{actorName}</span>{' '}
                          {log.message || log.action || 'updated status'}
                        </p>
                        {log.details && (
                          <p className="text-xs text-slate-400 mt-0.5 truncate">{log.details}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] font-medium text-slate-400 shrink-0 tabular-nums">
                      {formatTime(log.timestamp || log.at || log.createdAt)}
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="p-8 text-center text-sm text-slate-400">
                No recent activity recorded yet.
              </div>
            )}
          </div>
      </div>
    </div>
  )
}
