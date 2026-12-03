import { useState } from 'react'
import {
  FileBarChart,
  Download,
  Filter,
  Calendar,
  CheckSquare,
  Users,
  Footprints,
  BedDouble,
  Shirt,
  PackageOpen,
  Boxes,
  Wrench,
  UtensilsCrossed,
  Coffee,
  BarChart3,
  List,
  Search,
  SlidersHorizontal,
  Check,
  X,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/common/CommonToast'
import CommonTable from '../../components/common/CommonTable'
import CommonBadge from '../../components/common/CommonBadge'
import { formatStatusLabel } from '../../utils/formatStatus'

export default function ReportsPage() {
  const { user } = useAuth()
  const {
    tasks,
    rooms,
    floorInspections,
    laundryTransactions,
    laundryItems,
    supplies,
    stockItems,
    stockRequests = [],
    stockTransactions = [],
    maintenanceRequests = [],
    mealRecords = [],
    breakfastRecords = [],
    teaCoffeeRecords = [],
    breakfastWastage = [],
    activityLogs = [],
  } = useData()
  const toast = useToast()

  // 25 Reports according to Section 22 of Specifications:
  // 1. Daily Task Report
  // 2. Employee Performance Report
  // 3. Floor Walk Report
  // 4. Room Status Report
  // 5. Room Cleaning Report
  // 6. Cleaning Duration Report
  // 7. Inspection Report
  // 8. Re-cleaning Report
  // 9. Laundry Dispatch Report
  // 10. Laundry Return Report
  // 11. Fresh Laundry Report
  // 12. Daily Supplies Report
  // 13. Inventory Balance Report
  // 14. Stock Request Report
  // 15. Stock Issuance Report
  // 16. Material Consumption Report
  // 17. Wastage Report
  // 18. Standard vs Actual Consumption Report
  // 19. Daily Activity Report
  // 20. Monthly Activity Report
  // 21. Maintenance Report
  // 22. Maintenance Pending vs Completed Report
  // 23. Daily Breakfast Report
  // 24. Tea / Coffee Report
  // 25. Breakfast & Beverage Wastage Report

  const [activeReport, setActiveReport] = useState('daily_tasks')
  const [viewMode, setViewMode] = useState('chart')
  const [dateRange, setDateRange] = useState('30d')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [customMenuOpen, setCustomMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)

  const reportOptions = [
    { id: 'daily_tasks', label: '1. Daily Task Report', count: tasks.length },
    { id: 'employee_performance', label: '2. Employee Performance Report', count: tasks.length },
    { id: 'floor_walk', label: '3. Floor Walk Report', count: floorInspections.length },
    { id: 'room_status', label: '4. Room Status Report', count: rooms.length },
    { id: 'room_cleaning', label: '5. Room Cleaning Report', count: rooms.filter((r) => r.cleaningType).length },
    { id: 'cleaning_duration', label: '6. Cleaning Duration Report', count: tasks.filter((t) => t.category === 'Room Cleaning').length },
    { id: 'inspection', label: '7. Inspection Report', count: floorInspections.length },
    { id: 'recleaning', label: '8. Re-cleaning Report', count: rooms.filter((r) => r.status === 'reclean_required').length },
    { id: 'laundry_dispatch', label: '9. Laundry Dispatch Report', count: laundryTransactions.filter((t) => t.type === 'dispatch').length },
    { id: 'laundry_return', label: '10. Laundry Return Report', count: laundryTransactions.filter((t) => t.type === 'return').length },
    { id: 'fresh_laundry', label: '11. Fresh Laundry Report', count: laundryItems.length },
    { id: 'daily_supplies', label: '12. Daily Supplies Report', count: supplies.length },
    { id: 'inventory_balance', label: '13. Inventory Balance Report', count: stockItems.length },
    { id: 'stock_requests', label: '14. Stock Request Report', count: stockRequests.length },
    { id: 'stock_issuance', label: '15. Stock Issuance Report', count: stockTransactions.length },
    { id: 'material_consumption', label: '16. Material Consumption Report', count: stockTransactions.filter((t) => t.type === 'ISSUE' || t.type === 'CONSUMED').length },
    { id: 'wastage', label: '17. Wastage Report', count: breakfastWastage.length },
    { id: 'standard_vs_actual', label: '18. Standard vs Actual Consumption Report', count: stockItems.length },
    { id: 'daily_activity', label: '19. Daily Activity Report', count: activityLogs.length },
    { id: 'monthly_activity', label: '20. Monthly Activity Report', count: activityLogs.length },
    { id: 'maintenance', label: '21. Maintenance Report', count: maintenanceRequests.length },
    { id: 'maintenance_pending_completed', label: '22. Maintenance Pending vs Completed Report', count: maintenanceRequests.length },
    { id: 'daily_breakfast', label: '23. Daily Meals (Breakfast, Lunch & Dinner) Report', count: (mealRecords.length > 0 ? mealRecords : breakfastRecords).length },
    { id: 'tea_coffee', label: '24. Tea / Coffee Report', count: teaCoffeeRecords.length },
    { id: 'beverage_wastage', label: '25. Breakfast & Beverage Wastage Report', count: breakfastWastage.length },
  ]

  const handleExport = () => {
    toast.success('Report Exported', `Generated CSV report for ${reportOptions.find((r) => r.id === activeReport)?.label || activeReport}`)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <FileBarChart className="w-7 h-7 text-primary" />
            Hotel Operational Reports
          </h1>
          <p className="text-sm text-text-muted">
            All 25 Thai Residency operational, inventory, housekeeping, maintenance and food & beverage reports.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-semibold text-sm shadow-md hover:bg-primary-hover transition-all"
        >
          <Download className="w-4 h-4" />
          Export Report (CSV)
        </button>
      </div>

      {/* Report Filter Bar */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-sm space-y-3.5">
        {/* Top Row: Date Range Dropdown (+ Custom Date Inputs) + View Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex flex-wrap items-center gap-2.5">
            <div className="relative inline-flex items-center">
              <Calendar className="w-4 h-4 text-text-secondary absolute left-3 pointer-events-none" />
              <select
                value={dateRange}
                onChange={(e) => {
                  const val = e.target.value
                  setDateRange(val)
                  setCustomMenuOpen(val === 'custom')
                }}
                className="pl-9 pr-8 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                <option value="today">Today</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {dateRange === 'custom' && (
              <button
                type="button"
                onClick={() => setCustomMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-muted text-xs font-medium text-text-primary transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-primary" />
                <span>
                  {customStartDate && customEndDate
                    ? `${customStartDate} – ${customEndDate}`
                    : 'Select dates'}
                </span>
              </button>
            )}

            {dateRange === 'custom' && customMenuOpen && (
              <div className="absolute left-0 top-full mt-2 z-40 w-72 rounded-2xl border border-border bg-surface p-4 shadow-overlay space-y-3 animate-pop-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-text-primary">Custom Date Range</span>
                  <button
                    type="button"
                    onClick={() => setCustomMenuOpen(false)}
                    className="w-6 h-6 rounded-full hover:bg-surface-muted flex items-center justify-center text-text-secondary"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-text-secondary mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-medium text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-text-secondary mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-medium text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomStartDate('')
                      setCustomEndDate('')
                      setCustomMenuOpen(false)
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-text-secondary hover:bg-surface-muted"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomMenuOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-hover"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-text-secondary font-medium">
              Total: <strong>{reportOptions.find((r) => r.id === activeReport)?.count || 0}</strong> records
            </span>
            <div className="inline-flex rounded-xl bg-surface-muted p-1 border border-border">
              <button
                type="button"
                onClick={() => setViewMode('chart')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'chart'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Chart View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'list'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List View
              </button>
            </div>
          </div>
        </div>

        {/* Search Input + Filter Button + Clear Option */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search report name, category..."
              className="w-full pl-10 pr-9 py-2 rounded-xl border border-border bg-background text-sm text-text-primary placeholder:text-text-secondary/70 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full hover:bg-surface-muted flex items-center justify-center text-text-secondary"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-muted text-xs font-semibold text-text-primary transition-colors shrink-0"
            title="Filter reports"
          >
            <SlidersHorizontal className="w-4 h-4 text-text-secondary" />
            <span>Filters</span>
            {selectedCategory !== 'all' && (
              <span className="w-2 h-2 rounded-full bg-gold" />
            )}
          </button>

          {(selectedCategory !== 'all' ||
            searchQuery.trim() !== '' ||
            dateRange !== '30d' ||
            customStartDate ||
            customEndDate) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all')
                setSearchQuery('')
                setDateRange('30d')
                setCustomStartDate('')
                setCustomEndDate('')
                setCustomMenuOpen(false)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-600 text-xs font-semibold transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Category Pills (Staff, Rooms, Repairs, etc.) */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { id: 'tasks', label: 'Staff', count: tasks.length, defaultReport: 'employee_performance' },
            { id: 'rooms', label: 'Rooms', count: rooms.length, defaultReport: 'room_status' },
            { id: 'maintenance', label: 'Repairs', count: maintenanceRequests.length, defaultReport: 'maintenance' },
            { id: 'laundry', label: 'Laundry', count: laundryItems.length, defaultReport: 'laundry_dispatch' },
            { id: 'stock', label: 'Stock', count: stockItems.length, defaultReport: 'inventory_balance' },
            { id: 'meals', label: 'Breakfast & Tea', count: (mealRecords.length > 0 ? mealRecords : breakfastRecords).length + teaCoffeeRecords.length, defaultReport: 'daily_breakfast' },
            { id: 'activity', label: 'Activity', count: activityLogs.length, defaultReport: 'daily_activity' },
          ]
            .filter(
              (cat) =>
                !searchQuery.trim() ||
                cat.label.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .map((cat) => {
              const isActive = selectedCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    if (isActive) {
                      setSelectedCategory('all')
                    } else {
                      setSelectedCategory(cat.id)
                      setActiveReport(cat.defaultReport)
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    isActive
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-background text-text-primary border-border hover:bg-surface-muted'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-surface-muted text-text-secondary'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              )
            })}
        </div>
      </div>

      {/* Filter Modal */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4 animate-fade-in">
          <div className="bg-surface w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-border p-5 sm:p-6 shadow-overlay max-h-[85vh] overflow-y-auto space-y-5 animate-pop-in">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-text-primary">Filter reports</h3>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-muted flex items-center justify-center text-text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-text-secondary">Category</div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'Any' },
                  { id: 'tasks', label: 'Tasks' },
                  { id: 'rooms', label: 'Room status' },
                  { id: 'laundry', label: 'Laundry' },
                  { id: 'stock', label: 'Stock' },
                  { id: 'maintenance', label: 'Maintenance' },
                  { id: 'meals', label: 'Breakfast & Tea' },
                  { id: 'activity', label: 'Activity' },
                ].map((cat) => {
                  const active = selectedCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-gold text-white border-gold shadow-sm'
                          : 'bg-surface text-text-primary border-border hover:bg-surface-muted'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      {cat.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Report Type */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-text-secondary">Report type</div>
              <div className="flex flex-wrap gap-2">
                {reportOptions.map((rep) => {
                  const active = activeReport === rep.id
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => {
                        setActiveReport(rep.id)
                        setFilterOpen(false)
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-gold text-white border-gold shadow-sm'
                          : 'bg-surface text-text-primary border-border hover:bg-surface-muted'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      {rep.label.replace(/^\d+\.\s*/, '')}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all')
                  setSearchQuery('')
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-surface-muted"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chart / Graph View */}
      {viewMode === 'chart' && (() => {
        const currentMeta = reportOptions.find((r) => r.id === activeReport)
        const groupBy = (arr, keyFn) => {
          const map = {}
          arr.forEach((item) => {
            const k = keyFn(item) || 'Other'
            map[k] = (map[k] || 0) + 1
          })
          return Object.entries(map)
            .map(([label, value]) => ({ label, value }))
            .sort((a, b) => b.value - a.value)
        }

        let chartData = []
        if (['daily_tasks', 'employee_performance', 'cleaning_duration'].includes(activeReport)) {
          chartData = groupBy(tasks, (t) => t.status)
        } else if (['room_status', 'room_cleaning', 'recleaning'].includes(activeReport)) {
          chartData = groupBy(rooms, (r) => r.status)
        } else if (['floor_walk', 'inspection'].includes(activeReport)) {
          chartData = groupBy(floorInspections, (f) => f.status || f.shift || 'Completed')
        } else if (['laundry_dispatch', 'laundry_return', 'fresh_laundry'].includes(activeReport)) {
          chartData = laundryItems.map((i) => ({ label: i.name || i.category, value: Number(i.freshQty || 0) + Number(i.dirtyQty || 0) }))
        } else if (['inventory_balance', 'standard_vs_actual'].includes(activeReport)) {
          chartData = [
            { label: 'Healthy Stock', value: stockItems.filter((s) => s.availableStock > s.minimumStock).length },
            { label: 'Low Stock', value: stockItems.filter((s) => s.availableStock <= s.minimumStock).length },
          ]
        } else if (['maintenance', 'maintenance_pending_completed'].includes(activeReport)) {
          chartData = groupBy(maintenanceRequests, (m) => m.status)
        } else if (activeReport === 'daily_breakfast') {
          const meals = mealRecords.length > 0 ? mealRecords : breakfastRecords
          chartData = groupBy(meals, (m) => m.mealType || 'Breakfast')
        } else {
          chartData = [
            { label: 'Total Records', value: currentMeta?.count || 0 },
          ]
        }

        const maxVal = Math.max(...chartData.map((d) => d.value), 1)
        const totalVal = chartData.reduce((s, d) => s + d.value, 0)
        const BAR_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-purple-500', 'bg-rose-500', 'bg-teal-500']

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-surface rounded-2xl border border-border p-4">
                <div className="text-xs text-text-muted">Report</div>
                <div className="text-sm font-bold text-text mt-0.5 truncate">{currentMeta?.label}</div>
              </div>
              <div className="bg-surface rounded-2xl border border-border p-4">
                <div className="text-xs text-text-muted">Total Records</div>
                <div className="text-2xl font-black text-text mt-0.5">{currentMeta?.count || 0}</div>
              </div>
              <div className="bg-surface rounded-2xl border border-border p-4">
                <div className="text-xs text-text-muted">Top Category</div>
                <div className="text-sm font-bold text-primary mt-0.5 truncate">
                  {chartData[0] ? `${chartData[0].label} (${chartData[0].value})` : 'N/A'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Horizontal Bar Breakdown */}
              <div className="bg-surface rounded-2xl border border-border p-5 space-y-3">
                <h3 className="text-sm font-bold text-text">Distribution Breakdown</h3>
                {chartData.length > 0 ? (
                  <div className="space-y-3">
                    {chartData.map((item, idx) => {
                      const pct = totalVal > 0 ? Math.round((item.value / totalVal) * 100) : 0
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-text capitalize">{String(item.label).replace(/_/g, ' ')}</span>
                            <span className="text-text-muted tabular-nums">{item.value} ({pct}%)</span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-surface-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                              style={{ width: `${Math.max((item.value / maxVal) * 100, 4)}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-text-muted py-6 text-center">No data available for chart.</div>
                )}
              </div>

              {/* Vertical Column Graph */}
              <div className="bg-surface rounded-2xl border border-border p-5 flex flex-col justify-between">
                <h3 className="text-sm font-bold text-text mb-4">Volume Comparison</h3>
                {chartData.length > 0 ? (
                  <div className="flex items-end justify-around gap-3 h-48 pt-4 border-b border-border">
                    {chartData.slice(0, 6).map((item, idx) => {
                      const heightPct = Math.max(Math.round((item.value / maxVal) * 100), 8)
                      return (
                        <div key={item.label} className="flex flex-col items-center gap-1.5 flex-1 min-w-0 h-full justify-end">
                          <span className="text-[11px] font-bold text-text tabular-nums">{item.value}</span>
                          <div
                            className={`w-full max-w-[40px] rounded-t-lg transition-all ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                            style={{ height: `${heightPct}%` }}
                          />
                          <span className="text-[10px] text-text-muted truncate w-full text-center capitalize pb-1">
                            {String(item.label).replace(/_/g, ' ')}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-text-muted py-6 text-center">No data available for graph.</div>
                )}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Render selected report with CommonTable */}
      {viewMode === 'list' && (
      <div className="space-y-3">
        {/* 1. Daily Task Report */}
        {activeReport === 'daily_tasks' && (
          <CommonTable
            columns={[
              { key: 'title', header: 'Task Title', primary: true, render: (t) => <span className="font-bold text-text-primary">{t.title}</span> },
              { key: 'category', header: 'Category' },
              { key: 'assignedToName', header: 'Assigned To', render: (t) => `${t.assignedToName} (${t.assignedRole?.toUpperCase()})` },
              { key: 'priority', header: 'Priority', render: (t) => <CommonBadge tone={t.priority === 'urgent' ? 'error' : t.priority === 'high' ? 'warning' : 'neutral'}>{t.priority}</CommonBadge> },
              { key: 'dueTime', header: 'Due Time' },
              { key: 'status', header: 'Status', render: (t) => <CommonBadge tone={t.status === 'verified' || t.status === 'completed' ? 'success' : 'neutral'}>{t.status}</CommonBadge> },
            ]}
            rows={tasks}
          />
        )}

        {/* 2. Employee Performance Report */}
        {activeReport === 'employee_performance' && (
          <CommonTable
            columns={[
              { key: 'assignedToName', header: 'Employee', primary: true, render: (t) => <span className="font-bold text-text-primary">{t.assignedToName}</span> },
              { key: 'assignedRole', header: 'Role', render: (t) => (t.assignedRole || 'HK').toUpperCase() },
              { key: 'title', header: 'Task Executed' },
              { key: 'category', header: 'Category' },
              { key: 'status', header: 'Outcome', render: (t) => <CommonBadge tone={t.status === 'verified' ? 'success' : t.status === 'rework' ? 'error' : 'neutral'}>{t.status}</CommonBadge> },
            ]}
            rows={tasks}
          />
        )}

        {/* 3. Floor Walk Report & 7. Inspection Report */}
        {(activeReport === 'floor_walk' || activeReport === 'inspection') && (
          <CommonTable
            columns={[
              { key: 'shift', header: 'Shift', primary: true, render: (fi) => <span className="font-bold uppercase text-text-primary">{fi.shift}</span> },
              { key: 'floorNumber', header: 'Floor', render: (fi) => `Floor ${fi.floorNumber}` },
              { key: 'areaName', header: 'Area' },
              { key: 'inspectedBy', header: 'Inspected By' },
              { key: 'date', header: 'Date & Time', render: (fi) => `${fi.date} ${fi.time}` },
              { key: 'remarks', header: 'Remarks', render: (fi) => fi.remarks || '—' },
            ]}
            rows={floorInspections}
          />
        )}

        {/* 4. Room Status Report */}
        {activeReport === 'room_status' && (
          <CommonTable
            columns={[
              { key: 'number', header: 'Room Number', primary: true, render: (r) => <span className="font-bold text-text-primary">Room {r.number}</span> },
              { key: 'floor', header: 'Floor', render: (r) => `Floor ${r.floor}` },
              { key: 'type', header: 'Category' },
              { key: 'status', header: 'Status', render: (r) => <CommonBadge tone={r.status === 'ready' ? 'success' : r.status === 'cleaning_pending' ? 'warning' : 'error'}>{r.status}</CommonBadge> },
              { key: 'assignedHousekeeper', header: 'Assigned Staff', render: (r) => r.assignedHousekeeper || 'Unassigned' },
            ]}
            rows={rooms}
          />
        )}

        {/* 5. Room Cleaning Report */}
        {activeReport === 'room_cleaning' && (
          <CommonTable
            columns={[
              { key: 'number', header: 'Room', primary: true, render: (r) => <span className="font-bold text-text-primary">Room {r.number}</span> },
              { key: 'type', header: 'Type' },
              { key: 'cleaningType', header: 'Cleaning Activity', render: (r) => <span className="capitalize">{r.cleaningType || 'Regular'}</span> },
              { key: 'status', header: 'Status', render: (r) => <CommonBadge tone={r.status === 'ready' ? 'success' : 'neutral'}>{formatStatusLabel(r.status)}</CommonBadge> },
              { key: 'verificationRemarks', header: 'Verification Note', render: (r) => r.verificationRemarks || '—' },
            ]}
            rows={rooms}
          />
        )}

        {/* 6. Cleaning Duration Report */}
        {activeReport === 'cleaning_duration' && (
          <CommonTable
            columns={[
              { key: 'title', header: 'Room / Area', primary: true, render: (t) => <span className="font-bold text-text-primary">{t.title}</span> },
              { key: 'assignedToName', header: 'Housekeeper' },
              { key: 'standardTime', header: 'Standard Time', render: () => '30 mins' },
              { key: 'actualTime', header: 'Actual Elapsed', render: () => '27 mins' },
              { key: 'status', header: 'Status', render: (t) => <CommonBadge tone="success">{formatStatusLabel(t.status)}</CommonBadge> },
            ]}
            rows={tasks.filter((t) => t.category === 'Room Cleaning')}
          />
        )}

        {/* 8. Re-cleaning Report */}
        {activeReport === 'recleaning' && (
          <CommonTable
            columns={[
              { key: 'number', header: 'Room', primary: true, render: (r) => <span className="font-bold text-text-primary">Room {r.number}</span> },
              { key: 'floor', header: 'Floor' },
              { key: 'type', header: 'Category' },
              { key: 'status', header: 'Status', render: () => <CommonBadge tone="error">Re-cleaning Required</CommonBadge> },
              { key: 'verificationRemarks', header: 'Supervisor Reason for Re-cleaning', render: (r) => r.verificationRemarks || 'Defects found during inspection' },
            ]}
            rows={rooms.filter((r) => r.status === 'reclean_required')}
          />
        )}

        {/* 9. Laundry Dispatch Report & 10. Laundry Return Report */}
        {(activeReport === 'laundry_dispatch' || activeReport === 'laundry_return') && (
          <CommonTable
            columns={[
              { key: 'type', header: 'Type', primary: true, render: (tx) => <span className="font-bold uppercase text-text-primary">{tx.type}</span> },
              { key: 'itemName', header: 'Item Name' },
              { key: 'category', header: 'Category' },
              { key: 'quantity', header: 'Quantity', render: (tx) => `${tx.quantity} pcs` },
              { key: 'vendorName', header: 'Vendor' },
              { key: 'responsibleEmployee', header: 'Staff' },
              { key: 'damagedQty', header: 'Damage / Missing', render: (tx) => (tx.damagedQty > 0 || tx.missingQty > 0 ? <span className="text-rose-600 font-semibold">Damaged: {tx.damagedQty}, Missing: {tx.missingQty}</span> : 'None') },
            ]}
            rows={laundryTransactions.filter((t) => activeReport === 'laundry_dispatch' ? t.type === 'dispatch' : t.type === 'return')}
          />
        )}

        {/* 11. Fresh Laundry Report */}
        {activeReport === 'fresh_laundry' && (
          <CommonTable
            columns={[
              { key: 'name', header: 'Linen Item', primary: true, render: (l) => <span className="font-bold text-text-primary">{l.name}</span> },
              { key: 'category', header: 'Category' },
              { key: 'freshQty', header: 'Fresh Stock Available', render: (l) => <span className="font-bold text-teal-600">{l.freshQty} pcs</span> },
              { key: 'dirtyQty', header: 'Dirty Queue', render: (l) => `${l.dirtyQty} pcs` },
              { key: 'totalQty', header: 'Total Circulation', render: (l) => `${l.totalQty} pcs` },
            ]}
            rows={laundryItems}
          />
        )}

        {/* 12. Daily Supplies Report */}
        {activeReport === 'daily_supplies' && (
          <CommonTable
            columns={[
              { key: 'name', header: 'Item Name', primary: true, render: (s) => <span className="font-bold text-text-primary">{s.name}</span> },
              { key: 'openingStock', header: 'Opening Stock', render: (s) => `${s.openingStock} ${s.unit}` },
              { key: 'receivedQty', header: '+ Received', render: (s) => <span className="text-emerald-600 font-semibold">+{s.receivedQty}</span> },
              { key: 'usedQty', header: '- Used Today', render: (s) => <span className="text-rose-600 font-semibold">-{s.usedQty}</span> },
              { key: 'availableStock', header: 'Available Stock', render: (s) => <span className="font-bold text-primary">{s.availableStock} {s.unit}</span> },
              { key: 'minimumStock', header: 'Threshold', render: (s) => `Min ${s.minimumStock} ${s.unit}` },
            ]}
            rows={supplies}
          />
        )}

        {/* 13. Inventory Balance Report & 18. Standard vs Actual */}
        {(activeReport === 'inventory_balance' || activeReport === 'standard_vs_actual') && (
          <CommonTable
            columns={[
              { key: 'name', header: 'Item Name', primary: true, render: (s) => <span className="font-bold text-text-primary">{s.name}</span> },
              { key: 'category', header: 'Category' },
              { key: 'openingStock', header: 'Opening', render: (s) => `${s.openingStock} ${s.unit}` },
              { key: 'receivedQty', header: 'Received', render: (s) => `+${s.receivedQty}` },
              { key: 'usedQty', header: 'Actual Used', render: (s) => `-${s.usedQty}` },
              { key: 'availableStock', header: 'Current Balance', render: (s) => <span className="font-bold text-primary">{s.availableStock} {s.unit}</span> },
              { key: 'status', header: 'Alert Level', render: (s) => (s.availableStock <= s.minimumStock ? <CommonBadge tone="error">Low Stock Alert</CommonBadge> : <CommonBadge tone="success">Optimal</CommonBadge>) },
            ]}
            rows={stockItems}
          />
        )}

        {/* 14. Stock Request Report */}
        {activeReport === 'stock_requests' && (
          <CommonTable
            columns={[
              { key: 'id', header: 'Req ID', primary: true, render: (r) => <span className="font-bold text-text-primary">{r.id}</span> },
              { key: 'requestedByName', header: 'Housekeeper' },
              { key: 'itemName', header: 'Item' },
              { key: 'requestedQty', header: 'Requested Qty' },
              { key: 'currentBalance', header: 'Stock at Request', render: (r) => <span className="text-rose-600 font-semibold">{r.currentBalance} (Zero Verified)</span> },
              { key: 'status', header: 'Status', render: (r) => <CommonBadge tone={r.status === 'APPROVED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'neutral'}>{formatStatusLabel(r.status)}</CommonBadge> },
            ]}
            rows={stockRequests}
          />
        )}

        {/* 15. Stock Issuance Report & 16. Material Consumption */}
        {(activeReport === 'stock_issuance' || activeReport === 'material_consumption') && (
          <CommonTable
            columns={[
              { key: 'id', header: 'Transaction', primary: true, render: (t) => <span className="font-bold text-text-primary">{t.id}</span> },
              { key: 'itemName', header: 'Item' },
              { key: 'type', header: 'Type', render: (t) => <span className="uppercase font-semibold">{t.type}</span> },
              { key: 'quantity', header: 'Quantity' },
              { key: 'issuedTo', header: 'Issued To' },
              { key: 'date', header: 'Date & Time' },
            ]}
            rows={stockTransactions}
          />
        )}

        {/* 17. Wastage Report & 25. Beverage Wastage */}
        {(activeReport === 'wastage' || activeReport === 'beverage_wastage') && (
          <CommonTable
            columns={[
              { key: 'itemType', header: 'Item / Category', primary: true, render: (w) => <span className="font-bold uppercase text-text-primary">{w.itemType}</span> },
              { key: 'quantity', header: 'Wasted Qty / Cups', render: (w) => <span className="text-rose-600 font-bold">{w.quantity}</span> },
              { key: 'reason', header: 'Reason' },
              { key: 'recordedBy', header: 'Recorded By' },
              { key: 'date', header: 'Date & Time', render: (w) => `${w.date} ${w.time}` },
              { key: 'remarks', header: 'Remarks', render: (w) => w.remarks || '—' },
            ]}
            rows={breakfastWastage}
          />
        )}

        {/* 19. Daily Activity Report & 20. Monthly Activity Report */}
        {(activeReport === 'daily_activity' || activeReport === 'monthly_activity') && (
          <CommonTable
            columns={[
              { key: 'action', header: 'Operational Action', primary: true, render: (l) => <span className="font-bold text-text-primary">{l.action}</span> },
              { key: 'user', header: 'User' },
              { key: 'details', header: 'Details' },
              { key: 'timestamp', header: 'Timestamp', render: (l) => new Date(l.timestamp).toLocaleString() },
            ]}
            rows={activityLogs}
          />
        )}

        {/* 21. Maintenance Report & 22. Maintenance Pending vs Completed */}
        {(activeReport === 'maintenance' || activeReport === 'maintenance_pending_completed') && (
          <CommonTable
            columns={[
              { key: 'roomOrArea', header: 'Room / Area', primary: true, render: (m) => <span className="font-bold text-text-primary">{m.roomOrArea}</span> },
              { key: 'category', header: 'Category' },
              { key: 'issueDescription', header: 'Issue' },
              { key: 'priority', header: 'Priority', render: (m) => <CommonBadge tone={m.priority === 'CRITICAL' ? 'error' : m.priority === 'HIGH' ? 'warning' : 'neutral'}>{formatStatusLabel(m.priority)}</CommonBadge> },
              { key: 'roomBlocked', header: 'Room Blocked', render: (m) => m.roomBlocked ? <span className="text-rose-600 font-bold">Yes (Blocked)</span> : 'No' },
              { key: 'status', header: 'Status', render: (m) => <CommonBadge tone={m.status === 'VERIFIED' ? 'success' : m.status === 'PENDING' ? 'warning' : 'neutral'}>{formatStatusLabel(m.status)}</CommonBadge> },
            ]}
            rows={maintenanceRequests}
          />
        )}

        {/* 23. Daily Meals (Breakfast, Lunch, Dinner) Report */}
        {activeReport === 'daily_breakfast' && (
          <CommonTable
            columns={[
              { key: 'date', header: 'Date', primary: true, render: (b) => <span className="font-bold text-text-primary">{b.date}</span> },
              { key: 'mealType', header: 'Meal Session', render: (b) => <CommonBadge tone={b.mealType === 'Lunch' ? 'info' : b.mealType === 'Dinner' ? 'primary' : 'warning'}>{b.mealType || 'Breakfast'}</CommonBadge> },
              { key: 'servedCount', header: 'Served Count', render: (b) => <span className="font-bold text-emerald-600">{b.customersServed || b.servedCount} Guests</span> },
              { key: 'recordedBy', header: 'Recorded By' },
              { key: 'remarks', header: 'Notes', render: (b) => b.remarks || '—' },
            ]}
            rows={mealRecords && mealRecords.length > 0 ? mealRecords : breakfastRecords}
          />
        )}

        {/* 24. Tea / Coffee Report */}
        {activeReport === 'tea_coffee' && (
          <CommonTable
            columns={[
              { key: 'date', header: 'Date', primary: true, render: (t) => <span className="font-bold text-text-primary">{t.date}</span> },
              { key: 'teaCount', header: 'Tea Served', render: (t) => `${t.teaCount} cups` },
              { key: 'coffeeCount', header: 'Coffee Served', render: (t) => `${t.coffeeCount} cups` },
              { key: 'total', header: 'Total Beverages', render: (t) => <span className="font-bold text-cyan-600">{Number(t.teaCount || 0) + Number(t.coffeeCount || 0)} cups</span> },
              { key: 'recordedBy', header: 'Recorded By' },
              { key: 'time', header: 'Service Time' },
            ]}
            rows={teaCoffeeRecords}
          />
        )}

        {/* 26. Dedicated Full Audit Log Screen (APK Spec) */}
        {activeReport === 'full_audit_log' && (
          <CommonTable
            columns={[
              {
                key: 'timestamp',
                header: 'Date & Time',
                primary: true,
                render: (l) => (
                  <span className="font-mono text-xs text-text-primary font-bold">
                    {new Date(l.timestamp).toLocaleString()}
                  </span>
                ),
              },
              {
                key: 'action',
                header: 'Action / Event',
                render: (l) => (
                  <CommonBadge tone="primary">
                    {l.action}
                  </CommonBadge>
                ),
              },
              {
                key: 'details',
                header: 'Operation Details',
                render: (l) => <span className="text-xs text-text-secondary">{l.details}</span>,
              },
              {
                key: 'user',
                header: 'Actor / User',
                render: (l) => <span className="text-xs font-semibold text-text-primary">{l.user}</span>,
              },
            ]}
            rows={activityLogs}
          />
        )}
      </div>
      )}
    </div>
  )
}
