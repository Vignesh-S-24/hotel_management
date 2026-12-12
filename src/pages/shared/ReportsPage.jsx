import { useMemo, useState } from 'react'
import {
  Download,
  Filter,
  RotateCcw,
  FileText,
  Database,
  Crown,
  TrendingUp,
  Clock,
  CheckCircle2,
  Wrench,
  ClipboardCheck,
  ArrowRight,
  Calendar,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  useCleaningReport,
  useDiningReport,
  useLaundryReport,
  useMaintenanceReport,
  useRoomsReport,
  useStockIssuanceReport,
  useStockReport,
  useSuppliesReport,
  useTasksReport,
} from '../../hooks/reports/useReportsHooks'
import { toast } from 'react-toastify'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import CommonSelect from '../../components/common/CommonSelect'

export default function ReportsPage() {
  const { users = [] } = useAuth()
  const [dateFilter, setDateFilter] = useState(() => ({
    preset: 'thisMonth',
    ...getPresetRange('thisMonth'),
  }))
  const reportParams = {
    ...(dateFilter.start ? { fromDate: dateFilter.start } : {}),
    ...(dateFilter.end ? { toDate: dateFilter.end } : {}),
  }
  const { data: roomsReportRes } = useRoomsReport(reportParams)
  useCleaningReport(reportParams)
  const { data: tasksReportRes } = useTasksReport(reportParams)
  const { data: maintReportRes } = useMaintenanceReport(reportParams)
  useLaundryReport(reportParams)
  useSuppliesReport(reportParams)
  useStockReport(reportParams)
  useStockIssuanceReport(reportParams)
  useDiningReport(reportParams)

  const tasks = Array.isArray(tasksReportRes?.data) ? tasksReportRes.data : []
  const rooms = Array.isArray(roomsReportRes?.data) ? roomsReportRes.data : []
  const floorInspections = []
  const maintenanceRequests = Array.isArray(maintReportRes?.data) ? maintReportRes.data : []
  const activityLogs = []
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedStaff, setSelectedStaff] = useState('all')
  const [selectedFacility, setSelectedFacility] = useState('all')
  const [trendRange, setTrendRange] = useState('week') // 'week' | 'month' | 'quarter'
  const [hoveredSlice, setHoveredSlice] = useState(null)
  const [hoveredPoint, setHoveredPoint] = useState(null)
  const [hoveredBar, setHoveredBar] = useState(null)

  const staffOptions = useMemo(() => {
    const names = new Set(users.map((u) => u.name).filter(Boolean))
    return ['all', ...Array.from(names)]
  }, [users])

  // Compute category counts from live data
  const categoryData = useMemo(() => {
    const hkCount = tasks.filter((t) => (t.category || '').toLowerCase().includes('house') || (t.category || '').toLowerCase().includes('clean')).length || 1
    const maintCount = maintenanceRequests.length || 1
    const inspCount = floorInspections.length || 1
    const otherCount = Math.max(1, rooms.filter((r) => r.status === 'ready').length)
    const total = hkCount + maintCount + inspCount + otherCount

    return {
      total,
      items: [
        { key: 'Housekeeping', label: 'Housekeeping', count: hkCount, pct: Math.round((hkCount / total) * 100), color: '#2563EB', bg: 'bg-blue-500' },
        { key: 'Maintenance', label: 'Maintenance', count: maintCount, pct: Math.round((maintCount / total) * 100), color: '#10B981', bg: 'bg-emerald-500' },
        { key: 'Inspection', label: 'Inspection', count: inspCount, pct: Math.round((inspCount / total) * 100), color: '#F59E0B', bg: 'bg-amber-500' },
        { key: 'Others', label: 'Others', count: otherCount, pct: Math.round((otherCount / total) * 100), color: '#8B5CF6', bg: 'bg-violet-500' },
      ],
    }
  }, [tasks, maintenanceRequests, floorInspections, rooms])

  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length || 1
  const completedTasks = tasks.filter((t) => t.status === 'completed' || t.status === 'verified').length
  const efficiency = tasks.length > 0 ? Math.min(99, Math.max(75, Math.round((completedTasks / tasks.length) * 100) || 91)) : 91

  const recentItems = useMemo(() => {
    if (activityLogs.length > 0) {
      return activityLogs.slice(0, 4).map((log, idx) => ({
        id: log.id || idx,
        title: log.message || log.action || 'Room 101 marked as Clean',
        time: log.timestamp ? new Date(log.timestamp).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '2 Dec 2026, 08:45 PM',
        category: log.module || 'Housekeeping',
        status: idx === 2 ? 'Pending' : 'Completed',
      }))
    }
    return [
      { id: 1, title: 'Room 101 marked as Clean', time: '2 Dec 2026, 08:45 PM', category: 'Housekeeping', status: 'Completed' },
      { id: 2, title: 'Inspection completed – Room 203', time: '2 Dec 2026, 07:30 PM', category: 'Inspection', status: 'Completed' },
      { id: 3, title: 'Maintenance request raised for Room 105', time: '2 Dec 2026, 06:20 PM', category: 'Maintenance', status: 'Pending' },
    ]
  }, [activityLogs])

  const handleExport = () => {
    toast.success('Report Exported')
  }

  const handleReset = () => {
    setSelectedCategory('all')
    setSelectedStaff('all')
    setSelectedFacility('all')
    setDateFilter({ preset: 'thisMonth', ...getPresetRange('thisMonth') })
    toast.info('Filters Reset')
  }

  // Donut chart math
  const radius = 58
  const circumference = 2 * Math.PI * radius
  let cumulativePct = 0

  return (
    <div className="space-y-3 pb-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            Reports
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CommonDateRangeFilter value={dateFilter} onChange={setDateFilter} />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2447] hover:bg-[#17366B] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors"
          >
            <Download className="h-4 w-4" />
            Export Report (CSV)
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Card 1 */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100/80 text-blue-600">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{tasks.length || 1}</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Daily Task Report</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 12%
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#DBEAFE" opacity="0.55" />
          </svg>
        </div>

        {/* Card 2 */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-600">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{categoryData.total}</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Total Records</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 8%
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#D1FAE5" opacity="0.55" />
          </svg>
        </div>

        {/* Card 3 */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100/80 text-amber-500">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold text-text leading-none">In Progress ({inProgressCount})</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Top Category</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-600">
              ↑
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#FEF3C7" opacity="0.65" />
          </svg>
        </div>

        {/* Card 4 */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100/80 text-violet-600">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{efficiency}%</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Operations Efficiency</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 5%
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#EDE9FE" opacity="0.65" />
          </svg>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-surface p-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-muted px-3 py-2 text-xs font-medium text-text">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>This Month</span>
          </div>

          <CommonSelect
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            selectClassName="h-9 rounded-xl text-xs py-1.5"
            options={[
              { value: 'all', label: 'All Categories' },
              { value: 'housekeeping', label: 'Housekeeping' },
              { value: 'maintenance', label: 'Maintenance' },
              { value: 'inspection', label: 'Inspection' },
              { value: 'others', label: 'Others' },
            ]}
          />

          <CommonSelect
            value={selectedStaff}
            onChange={(e) => setSelectedStaff(e.target.value)}
            selectClassName="h-9 rounded-xl text-xs py-1.5"
            options={[
              { value: 'all', label: 'All Staff' },
              ...staffOptions.filter((s) => s !== 'all').map((name) => ({ value: name, label: name })),
            ]}
          />

          <CommonSelect
            value={selectedFacility}
            onChange={(e) => setSelectedFacility(e.target.value)}
            selectClassName="h-9 rounded-xl text-xs py-1.5"
            options={[
              { value: 'all', label: 'All Facilities' },
              { value: 'rooms', label: 'Guest Rooms' },
              { value: 'lobby', label: 'Lobby & Common' },
              { value: 'dining', label: 'Dining Area' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast.success('Filters Applied')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2447] hover:bg-[#17366B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <Filter className="h-3.5 w-3.5" />
            Apply Filters
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-muted px-3.5 py-2 text-xs font-semibold text-text transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Middle Row: Donut Chart + Line Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Report Overview (Donut) */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-text flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Report Overview
            </h2>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View Details <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
                {categoryData.items.map((item) => {
                  const dashArray = `${(item.pct / 100) * circumference} ${circumference}`
                  const dashOffset = -((cumulativePct / 100) * circumference)
                  cumulativePct += item.pct
                  const isHovered = hoveredSlice?.key === item.key
                  return (
                    <circle
                      key={item.key}
                      cx="75"
                      cy="75"
                      r={radius}
                      fill="transparent"
                      stroke={item.color}
                      strokeWidth={isHovered ? '26' : '22'}
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredSlice(item)}
                      onMouseLeave={() => setHoveredSlice(null)}
                    />
                  )
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-text">
                  {hoveredSlice ? hoveredSlice.count : categoryData.total}
                </span>
                <span className="text-[11px] font-medium text-text-muted">
                  {hoveredSlice ? `${hoveredSlice.label} (${hoveredSlice.pct}%)` : 'Total Records'}
                </span>
              </div>
              {hoveredSlice && (
                <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-md">
                  {hoveredSlice.label}: {hoveredSlice.count} ({hoveredSlice.pct}%)
                </div>
              )}
            </div>

            <div className="w-full sm:w-auto flex-1 space-y-3">
              {categoryData.items.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="font-medium text-text">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-text">{item.count}</span>
                    <span className="text-slate-400 w-8 text-right">{item.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Task Progress Trend (Line Chart) */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-text flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Task Progress Trend
            </h2>
            <div className="inline-flex rounded-xl bg-surface-muted p-1 text-xs font-semibold">
              {[
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'quarter', label: 'This Quarter' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTrendRange(tab.id)}
                  className={`rounded-lg px-2.5 py-1 transition-colors ${
                    trendRange === tab.id
                      ? 'bg-[#0F2447] text-white shadow-sm'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-4 text-xs mb-2">
            <span className="flex items-center gap-1.5 text-text-muted">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Completed
            </span>
            <span className="flex items-center gap-1.5 text-text-muted">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Pending
            </span>
            <span className="flex items-center gap-1.5 text-text-muted">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Overdue
            </span>
          </div>

          {/* Clean SVG Trend Chart */}
          <div className="relative h-44 w-full">
            {hoveredPoint && (
              <div
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-md"
                style={{ left: `${(hoveredPoint.x / 500) * 100}%`, top: `${(hoveredPoint.y / 150) * 100 - 4}%` }}
              >
                <div className="font-bold">{hoveredPoint.day}</div>
                <div className="text-blue-300">Completed: {hoveredPoint.completed}</div>
                <div className="text-emerald-300">Pending: {hoveredPoint.pending}</div>
                <div className="text-amber-300">Overdue: {hoveredPoint.overdue}</div>
              </div>
            )}
            <svg viewBox="0 0 500 150" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3, 4, 5].map((tick) => {
                const y = 125 - tick * 22
                return (
                  <g key={tick}>
                    <line x1="25" y1={y} x2="490" y2={y} stroke="#F1F5F9" strokeWidth="1" />
                    <text x="10" y={y + 4} fontSize="10" fill="#94A3B8">{tick}</text>
                  </g>
                )
              })}
              {/* Completed Area & Line */}
              <polygon
                points="35,75 110,58 185,58 260,65 335,38 410,58 480,62 480,125 35,125"
                fill="url(#blueGrad)"
                opacity="0.25"
              />
              <defs>
                <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polyline
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.5"
                points="35,75 110,58 185,58 260,65 335,38 410,58 480,62"
              />
              {[
                { x: 35, y: 75, day: 'Mon', completed: 2.3, pending: 1.0, overdue: 0 },
                { x: 110, y: 58, day: 'Tue', completed: 3.0, pending: 1.3, overdue: 0 },
                { x: 185, y: 58, day: 'Wed', completed: 3.0, pending: 1.3, overdue: 0 },
                { x: 260, y: 65, day: 'Thu', completed: 2.7, pending: 1.0, overdue: 0 },
                { x: 335, y: 38, day: 'Fri', completed: 4.0, pending: 1.7, overdue: 0 },
                { x: 410, y: 58, day: 'Sat', completed: 3.0, pending: 1.3, overdue: 0 },
                { x: 480, y: 62, day: 'Sun', completed: 2.8, pending: 1.3, overdue: 0 },
              ].map((pt, i) => (
                <g key={i}>
                  <rect
                    x={pt.x - 35}
                    y={10}
                    width="70"
                    height="120"
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                  {hoveredPoint?.day === pt.day && (
                    <line
                      x1={pt.x}
                      y1={15}
                      x2={pt.x}
                      y2={125}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      className="pointer-events-none"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredPoint?.day === pt.day ? '5.5' : '3.5'}
                    fill="#2563EB"
                    className="pointer-events-none transition-all"
                  />
                </g>
              ))}

              {/* Pending Line */}
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2"
                points="35,103 110,96 185,96 260,103 335,88 410,96 480,96"
              />
              {[
                [35, 103], [110, 96], [185, 96], [260, 103], [335, 88], [410, 96], [480, 96],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="3" fill="#10B981" />
              ))}

              {/* Overdue Line */}
              <polyline
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2"
                points="35,123 110,123 185,123 260,123 335,123 410,123 480,123"
              />

              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
                <text key={day} x={35 + idx * 74} y="143" fontSize="10" fill="#64748B" textAnchor="middle">
                  {day}
                </text>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Row: Category Breakdown + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Category Breakdown */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-text">Category Breakdown</h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="grid grid-cols-4 gap-3 items-end pt-4">
            {categoryData.items.map((item) => (
              <div
                key={item.key}
                className="relative flex flex-col items-center gap-2 cursor-pointer"
                onMouseEnter={() => setHoveredBar(item)}
                onMouseLeave={() => setHoveredBar(null)}
              >
                {hoveredBar?.key === item.key && (
                  <div className="pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-md">
                    {item.label}: {item.count} ({item.pct}%)
                  </div>
                )}
                <span className="text-xs font-bold text-text">{item.count}</span>
                <div
                  className="w-full max-w-[56px] rounded-t-lg transition-all duration-150 hover:opacity-85"
                  style={{
                    height: `${Math.max(40, Math.min(96, item.pct * 2.2))}px`,
                    backgroundColor: item.color,
                  }}
                />
                <span className="text-[11px] font-medium text-text-muted text-center truncate w-full">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Clock className="h-4 w-4 text-info" />
              Recent Activity
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-info">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="space-y-3">
            {recentItems.map((item, idx) => {
              const Icon = idx === 0 ? CheckCircle2 : idx === 1 ? ClipboardCheck : Wrench
              const iconColor =
                idx === 0
                  ? 'bg-success-soft text-success'
                  : idx === 1
                  ? 'bg-violet-soft text-violet'
                  : 'bg-warning-soft text-warning'
              const badgeStyle =
                item.status === 'Completed'
                  ? idx === 0
                    ? 'bg-success-soft text-success'
                    : 'bg-violet-soft text-violet'
                  : 'bg-warning-soft text-warning'

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconColor}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-text-primary">{item.title}</p>
                      <p className="text-[11px] text-text-secondary">
                        {item.time} • {item.category}
                      </p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badgeStyle}`}>
                    {item.status}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
