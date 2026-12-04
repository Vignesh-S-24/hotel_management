import { useMemo, useState } from 'react'
import {
  ShieldCheck,
  Download,
  Filter,
  RotateCcw,
  FileText,
  Users,
  Clock,
  Calendar,
  BedDouble,
  ClipboardCheck,
  Boxes,
  Wrench,
  BarChart3,
  Cpu,
  ChevronLeft,
  ChevronRight,
  Info,
  Zap,
  LayoutGrid,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../components/common/CommonToast'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import CommonSelect from '../../components/common/CommonSelect'

function getModuleMeta(moduleName = '') {
  const m = moduleName.toLowerCase()
  if (m.includes('room')) return { icon: BedDouble, color: 'text-blue-600', label: 'Rooms' }
  if (m.includes('inspect') || m.includes('walk')) return { icon: ClipboardCheck, color: 'text-violet-600', label: 'Inspection' }
  if (m.includes('suppl') || m.includes('stock') || m.includes('inv')) return { icon: Boxes, color: 'text-text', label: 'Supplies' }
  if (m.includes('maint') || m.includes('repair')) return { icon: Wrench, color: 'text-text', label: 'Maintenance' }
  if (m.includes('report')) return { icon: BarChart3, color: 'text-blue-600', label: 'Reports' }
  return { icon: Cpu, color: 'text-text-muted', label: moduleName || 'System' }
}

function getActionBadge(action = '') {
  const a = action.toLowerCase()
  if (a.includes('creat') || a.includes('add')) {
    return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30', prefix: '✓', label: 'Created' }
  }
  if (a.includes('delet') || a.includes('remov')) {
    return { bg: 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30', prefix: '✕', label: 'Deleted' }
  }
  if (a.includes('export')) {
    return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30', prefix: '↓', label: 'Exported' }
  }
  return { bg: 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30', prefix: '+', label: action || 'Updated' }
}

export default function AuditLogPage() {
  const { activityLogs = [] } = useData()
  const toast = useToast()

  const [dateFilter, setDateFilter] = useState(() => ({
    preset: 'last30Days',
    ...getPresetRange('thisMonth'),
  }))
  const [selectedUser, setSelectedUser] = useState('all')
  const [selectedModule, setSelectedModule] = useState('all')
  const [selectedAction, setSelectedAction] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Normalize logs or provide realistic fallback entries if empty
  const normalizedLogs = useMemo(() => {
    if (activityLogs.length > 0) {
      return activityLogs.map((log, i) => ({
        id: log.id || `log-${i}`,
        timestamp: log.timestamp || log.createdAt || new Date().toISOString(),
        user: log.actorName || log.user || 'Somchai Prasert',
        avatar: log.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80',
        module: log.module || log.type || 'Rooms',
        action: log.action || 'Updated',
        details: log.message || log.details || 'Room 203 status changed to Clean',
        ip: log.ip || `192.168.1.${10 + (i % 15)}`,
      }))
    }
    return [
      {
        id: '1',
        timestamp: '2026-12-04T11:32:00',
        user: 'Somchai Prasert',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80',
        module: 'Rooms',
        action: 'Updated',
        details: 'Room 203 status changed to Clean',
        ip: '192.168.1.10',
      },
      {
        id: '2',
        timestamp: '2026-12-04T10:45:00',
        user: 'Admin User',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80',
        module: 'Inspection',
        action: 'Created',
        details: 'New inspection added for Room 201',
        ip: '192.168.1.15',
      },
      {
        id: '3',
        timestamp: '2026-12-04T09:20:00',
        user: 'Somchai Prasert',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80',
        module: 'Supplies',
        action: 'Deleted',
        details: 'Laundry detergent request #LD-104',
        ip: '192.168.1.10',
      },
      {
        id: '4',
        timestamp: '2026-12-03T17:50:00',
        user: 'Admin User',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80',
        module: 'Maintenance',
        action: 'Updated',
        details: 'Maintenance status changed to Completed',
        ip: '192.168.1.20',
      },
      {
        id: '5',
        timestamp: '2026-12-03T14:17:00',
        user: 'Somchai Prasert',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80',
        module: 'Reports',
        action: 'Exported',
        details: 'Audit log exported (PDF)',
        ip: '192.168.1.10',
      },
    ]
  }, [activityLogs])

  const userOptions = useMemo(() => ['all', ...new Set(normalizedLogs.map((l) => l.user))], [normalizedLogs])
  const moduleOptions = useMemo(() => ['all', ...new Set(normalizedLogs.map((l) => getModuleMeta(l.module).label))], [normalizedLogs])

  const filteredLogs = useMemo(() => {
    return normalizedLogs.filter((log) => {
      if (selectedUser !== 'all' && log.user !== selectedUser) return false
      if (selectedModule !== 'all' && getModuleMeta(log.module).label !== selectedModule) return false
      if (selectedAction !== 'all' && !log.action.toLowerCase().includes(selectedAction.toLowerCase())) return false
      return true
    })
  }, [normalizedLogs, selectedUser, selectedModule, selectedAction])

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize))
  const paginatedLogs = filteredLogs.slice((page - 1) * pageSize, page * pageSize)

  const uniqueUsersCount = new Set(filteredLogs.map((l) => l.user)).size
  const criticalCount = filteredLogs.filter((l) => l.action.toLowerCase().includes('delet')).length

  const handleExport = () => {
    toast.success('Audit Log Exported', `Exported ${filteredLogs.length} audit log records.`)
  }

  const handleReset = () => {
    setSelectedUser('all')
    setSelectedModule('all')
    setSelectedAction('all')
    setPage(1)
    toast.info('Filters Reset', 'All audit log filters have been cleared.')
  }

  return (
    <div className="space-y-3 pb-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-primary" />
            Audit Log
          </h1>
          <p className="text-sm text-text-muted">
            Track all system activities, actions, and changes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CommonDateRangeFilter value={dateFilter} onChange={setDateFilter} />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2447] hover:bg-[#17366B] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors"
          >
            <Download className="h-4 w-4" />
            Export Audit Log
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100/80 text-blue-600">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{filteredLogs.length}</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Total Activities</p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 12%
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#DBEAFE" opacity="0.55" />
          </svg>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-600">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{uniqueUsersCount}</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Unique Users</p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 8%
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#D1FAE5" opacity="0.55" />
          </svg>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100/80 text-amber-500">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{criticalCount}</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">Critical Actions</p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 0%
            </span>
          </div>
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 w-full">
            <path d="M0,48 L0,36 C80,38 140,12 220,24 C260,30 285,18 300,10 L300,48 Z" fill="#FEF3C7" opacity="0.65" />
          </svg>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100/80 text-violet-600">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-text leading-none">{filteredLogs.length}</p>
                <p className="text-xs font-medium text-text-muted mt-1.5">System Events</p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
              ↑ 17%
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
            <span>Last 30 Days</span>
          </div>

          <CommonSelect
            value={selectedUser}
            onChange={(e) => { setSelectedUser(e.target.value); setPage(1) }}
            selectClassName="h-9 rounded-xl text-xs py-1.5"
            options={[
              { value: 'all', label: 'All Users' },
              ...userOptions.filter((u) => u !== 'all').map((u) => ({ value: u, label: u })),
            ]}
          />

          <CommonSelect
            value={selectedModule}
            onChange={(e) => { setSelectedModule(e.target.value); setPage(1) }}
            selectClassName="h-9 rounded-xl text-xs py-1.5"
            options={[
              { value: 'all', label: 'All Modules' },
              ...moduleOptions.filter((m) => m !== 'all').map((m) => ({ value: m, label: m })),
            ]}
          />

          <CommonSelect
            value={selectedAction}
            onChange={(e) => { setSelectedAction(e.target.value); setPage(1) }}
            selectClassName="h-9 rounded-xl text-xs py-1.5"
            options={[
              { value: 'all', label: 'All Actions' },
              { value: 'Created', label: 'Created' },
              { value: 'Updated', label: 'Updated' },
              { value: 'Deleted', label: 'Deleted' },
              { value: 'Exported', label: 'Exported' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast.success('Filters Applied', 'Audit log records updated.')}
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

      {/* Audit Log Records Table */}
      <div className="rounded-2xl border border-border bg-surface shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="text-sm font-bold text-text">
            Audit Log Records ({filteredLogs.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                <th className="py-3 px-5">Date & Time</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {paginatedLogs.map((log) => {
                const mod = getModuleMeta(log.module)
                const ModIcon = mod.icon
                const badge = getActionBadge(log.action)
                const formattedDate = new Date(log.timestamp).toLocaleString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })

                return (
                  <tr key={log.id} className="hover:bg-surface-muted/60 transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap font-medium text-text-muted">
                      {formattedDate}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={log.avatar}
                          alt={log.user}
                          className="h-7 w-7 rounded-full object-cover border border-slate-200"
                        />
                        <span className="font-semibold text-text">{log.user}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 font-medium text-text">
                        <ModIcon className={`h-4 w-4 ${mod.color}`} />
                        <span>{mod.label}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg}`}>
                        <span>{badge.prefix}</span>
                        <span>{badge.label}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-text font-medium">
                      {log.details}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-600" />
            <span>
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredLogs.length)} of {filteredLogs.length} records
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-text-muted">Rows:</span>
              <CommonSelect
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value))
                  setPage(1)
                }}
                selectClassName="h-8 rounded-lg text-xs py-1"
                options={[10, 20, 50, 100].map((size) => ({
                  value: size,
                  label: String(size),
                }))}
              />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-text-muted hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-semibold text-text">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-text-muted hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
