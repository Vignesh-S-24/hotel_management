import { useMemo, useState } from 'react'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import {
  ShieldCheck,
  Download,
  Search,
  Clock,
  Users,
  Activity,
  BedDouble,
  CheckCircle2,
  Wrench,
  Boxes,
  Shirt,
  UserCheck,
  Cpu,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../components/common/CommonToast'

function getDateGroupLabel(ts) {
  if (!ts) return 'Earlier'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return 'Earlier'
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function getTimeLabel(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function getEventStyle(type = '') {
  const t = type.toLowerCase()
  if (t.includes('room')) return { icon: BedDouble, bg: 'bg-blue-50 text-blue-600 border-blue-200', badge: 'bg-blue-50 text-blue-700', label: 'Room' }
  if (t.includes('maint') || t.includes('repair')) return { icon: Wrench, bg: 'bg-rose-50 text-rose-600 border-rose-200', badge: 'bg-rose-50 text-rose-700', label: 'Maintenance' }
  if (t.includes('laundry')) return { icon: Shirt, bg: 'bg-amber-50 text-amber-600 border-amber-200', badge: 'bg-amber-50 text-amber-700', label: 'Laundry' }
  if (t.includes('inv') || t.includes('stock')) return { icon: Boxes, bg: 'bg-purple-50 text-purple-600 border-purple-200', badge: 'bg-purple-50 text-purple-700', label: 'Inventory' }
  if (t.includes('inspect') || t.includes('verif')) return { icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600 border-emerald-200', badge: 'bg-emerald-50 text-emerald-700', label: 'Inspection' }
  if (t.includes('house') || t.includes('staff')) return { icon: UserCheck, bg: 'bg-teal-50 text-teal-600 border-teal-200', badge: 'bg-teal-50 text-teal-700', label: 'Staff' }
  return { icon: Cpu, bg: 'bg-slate-100 text-slate-600 border-slate-200', badge: 'bg-slate-100 text-slate-700', label: 'System' }
}

export default function AuditLogPage() {
  const { activityLogs = [] } = useData()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [selectedActor, setSelectedActor] = useState('all')
  const [dateFilter, setDateFilter] = useState(() => ({
    preset: 'thisMonth',
    ...getPresetRange('thisMonth'),
  }))

  const actors = useMemo(() => {
    const names = new Set(
      activityLogs.map((l) => l.actorName || l.user || 'System').filter(Boolean)
    )
    return ['all', ...Array.from(names)]
  }, [activityLogs])

  const filteredLogs = useMemo(() => {
    return activityLogs.filter((log) => {
      const ts = log.timestamp || log.createdAt
      if (ts && dateFilter.start && dateFilter.end) {
        const logDate = new Date(ts).toISOString().split('T')[0]
        if (logDate < dateFilter.start || logDate > dateFilter.end) return false
      }
      const actor = log.actorName || log.user || 'System'
      if (selectedActor !== 'all' && actor !== selectedActor) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        actor.toLowerCase().includes(q) ||
        (log.message || '').toLowerCase().includes(q) ||
        (log.action || '').toLowerCase().includes(q) ||
        (log.details || '').toLowerCase().includes(q)
      )
    })
  }, [activityLogs, search, selectedActor, dateFilter])

  const groupedByDate = useMemo(() => {
    const groups = []
    const map = new Map()
    filteredLogs.forEach((log) => {
      const ts = log.timestamp || log.at || log.createdAt
      const label = getDateGroupLabel(ts)
      if (!map.has(label)) {
        const entry = { label, items: [] }
        map.set(label, entry)
        groups.push(entry)
      }
      map.get(label).items.push(log)
    })
    return groups
  }, [filteredLogs])

  const todayStr = new Date().toISOString().split('T')[0]
  const todayCount = activityLogs.filter((l) => {
    const ts = l.timestamp || l.at || l.createdAt
    return ts && String(ts).startsWith(todayStr)
  }).length

  const handleExport = () => {
    toast.success('Audit Log Exported', `Exported ${filteredLogs.length} audit log entries.`)
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-primary" />
            System Audit Log
          </h1>
          <p className="text-sm text-text-muted">
            Chronological timeline of all user actions, room status changes, task updates, and system events.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export Audit Log
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-surface rounded-2xl border border-border p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-text">{activityLogs.length}</div>
            <div className="text-xs text-text-muted">Total Audit Events</div>
          </div>
        </div>
        <div className="bg-surface rounded-2xl border border-border p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-text">{todayCount}</div>
            <div className="text-xs text-text-muted">Events Today</div>
          </div>
        </div>
        <div className="bg-surface rounded-2xl border border-border p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-text">{Math.max(actors.length - 1, 0)}</div>
            <div className="text-xs text-text-muted">Active Actors</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface rounded-2xl border border-border p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by actor, room, or event..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-bg text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <select
          value={selectedActor}
          onChange={(e) => setSelectedActor(e.target.value)}
          className="px-3 py-2 rounded-xl border border-border bg-bg text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          {actors.map((actor) => (
            <option key={actor} value={actor}>
              {actor === 'all' ? 'All Actors' : actor}
            </option>
          ))}
        </select>
        <CommonDateRangeFilter value={dateFilter} onChange={setDateFilter} />
      </div>

      {/* Timeline */}
      <div className="bg-surface rounded-2xl border border-border p-4 sm:p-6">
        {groupedByDate.length > 0 ? (
          <div className="space-y-6">
            {groupedByDate.map((group) => (
              <div key={group.label} className="space-y-3">
                {/* Date Pill */}
                <div className="flex justify-center">
                  <span className="px-3.5 py-1 rounded-full bg-surface-muted border border-border text-xs font-bold text-text-secondary">
                    {group.label}
                  </span>
                </div>

                {/* Timeline Items */}
                <div className="relative space-y-3 before:absolute before:left-[98px] sm:before:left-[118px] before:top-2 before:bottom-2 before:w-px before:bg-border">
                  {group.items.map((log, idx) => {
                    const actor = log.actorName || log.user || 'System'
                    const ts = log.timestamp || log.at || log.createdAt
                    const style = getEventStyle(log.type)
                    const Icon = style.icon
                    return (
                      <div key={log.id || idx} className="relative flex items-start gap-3 sm:gap-4">
                        {/* Time */}
                        <div className="w-[70px] sm:w-[86px] text-right pt-2.5 text-[11px] font-medium text-text-muted tabular-nums shrink-0">
                          {getTimeLabel(ts)}
                        </div>

                        {/* Node Icon */}
                        <div
                          className={`relative z-10 w-8 h-8 rounded-full border ring-4 ring-surface flex items-center justify-center shrink-0 mt-1 ${style.bg}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>

                        {/* Event Card */}
                        <div className="flex-1 min-w-0 bg-bg/60 hover:bg-bg border border-border rounded-xl px-4 py-2.5 transition-colors">
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-bold text-teal-600">{actor}</span>
                            <span className="text-text font-medium">
                              {log.message || log.action || 'updated status'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${style.badge}`}>
                              {style.label}
                            </span>
                          </div>
                          {log.details && (
                            <p className="text-xs text-text-muted mt-1">{log.details}</p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-text-muted">
            No audit log entries match your filters.
          </div>
        )}
      </div>
    </div>
  )
}
