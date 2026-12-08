import { useEffect, useMemo, useState } from 'react'
import { Activity, CalendarClock, Download, FileText, History, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'react-toastify'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import CommonBadge from '../../components/common/CommonBadge'
import CommonButton from '../../components/common/CommonButton'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import { useAuditLogs } from '../../hooks/auditLogs/useAuditLogsHooks'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../utils/constants'
import { useUsers } from '../../hooks/users/useUsersHooks'
import { getAuditLogs } from '../../services/auditLogs/auditLogsService'
import AuditLogDetailDrawer from './audit/AuditLogDetailDrawer'
import {
  actionTone,
  dayBounds,
  formatDateTime,
  humanize,
  roleLabel,
  initials,
  logsToCsv,
  moduleMeta,
  normalizeLog,
  readLogList,
  readLogMeta,
  timeAgo,
} from './audit/auditUtils'

const DEFAULT_PAGE_SIZE = 20
const EXPORT_PAGE_SIZE = 100
const EXPORT_MAX_PAGES = 20

const todayIso = () => getPresetRange('today').start

export default function AuditLogPage() {
  const [range, setRange] = useState(() => ({ preset: 'thisMonth', ...getPresetRange('thisMonth') }))
  const [actorId, setActorId] = useState('')
  const [module, setModule] = useState('')
  const [action, setAction] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [selected, setSelected] = useState(null)
  const [exporting, setExporting] = useState(false)

  const filters = useMemo(
    () => ({
      ...dayBounds(range.start, range.end),
      actorId: actorId || undefined,
      module: module || undefined,
      action: action || undefined,
    }),
    [range.start, range.end, actorId, module, action],
  )

  const logsQuery = useAuditLogs({ page, limit: pageSize, ...filters }, { placeholderData: (prev) => prev })
  const logs = useMemo(() => readLogList(logsQuery.data).map(normalizeLog), [logsQuery.data])
  const meta = readLogMeta(logsQuery.data)
  const total = typeof meta?.total === 'number' ? meta.total : null

  const today = todayIso()
  const todayQuery = useAuditLogs({ page: 1, limit: 1, ...dayBounds(today, today) })
  const todayTotal = readLogMeta(todayQuery.data)?.total
  const latest = normalizeLog(readLogList(todayQuery.data)[0] || readLogList(logsQuery.data)[0] || {})

  const { user } = useAuth()
  const { data: usersRes } = useUsers(
    { limit: 100 },
    { enabled: user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR, retry: false },
  )
  const options = useFilterOptions(logs, usersRes)

  const resetPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }
  const hasFilters = Boolean(actorId || module || action)
  const clearFilters = () => {
    setActorId('')
    setModule('')
    setAction('')
    setPage(1)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const all = []
      for (let p = 1; p <= EXPORT_MAX_PAGES; p += 1) {
        const res = await getAuditLogs({ page: p, limit: EXPORT_PAGE_SIZE, ...filters })
        const batch = readLogList(res)
        all.push(...batch.map(normalizeLog))
        const m = readLogMeta(res)
        const more = m ? m.hasNextPage ?? p < (m.totalPages || 0) : batch.length === EXPORT_PAGE_SIZE
        if (!more || !batch.length) break
      }
      if (!all.length) {
        toast.info('Nothing to export for these filters')
        return
      }
      const blob = new Blob([`\ufeff${logsToCsv(all)}`], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `audit-log_${range.start || 'all'}_${range.end || ''}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Exported ${all.length} entries`)
    } catch {
      toast.error('Could not export the audit log')
    } finally {
      setExporting(false)
    }
  }

  const columns = [
    {
      key: 'event',
      header: 'Event',
      primary: true,
      render: (l) => (
        <div className="min-w-[220px] max-w-md">
          <div className="line-clamp-2 text-[13px] font-medium text-text-primary">
            {l.description || `${humanize(l.action)} · ${moduleMeta(l.module).label}`}
          </div>
          {(l.entityType || l.entityLabel) && (
            <div className="mt-0.5 truncate text-[11px] font-normal text-text-secondary">
              {[l.entityType && humanize(l.entityType), l.entityLabel].filter(Boolean).join(' · ')}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actor',
      header: 'User',
      render: (l) => (
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
            {initials(l.actorName)}
          </span>
          <div className="min-w-0">
            <div className="truncate font-semibold text-text-primary">{l.actorName}</div>
            {l.actorRole && <div className="truncate text-[11px] text-text-secondary">{roleLabel(l.actorRole)}</div>}
          </div>
        </div>
      ),
    },
    {
      key: 'module',
      header: 'Module',
      render: (l) => {
        const m = moduleMeta(l.module)
        const Icon = m.icon
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-text-primary">
            <Icon className="h-3.5 w-3.5 text-text-secondary" aria-hidden />
            {m.label}
          </span>
        )
      },
    },
    {
      key: 'action',
      header: 'Action',
      render: (l) => (
        <CommonBadge tone={actionTone(l.action)} dot>
          {humanize(l.action)}
        </CommonBadge>
      ),
    },
    {
      key: 'when',
      header: 'When',
      render: (l) => (
        <div className="whitespace-nowrap">
          <div className="font-medium text-text-primary">{formatDateTime(l.timestamp)}</div>
          <div className="text-[11px] text-text-secondary">{timeAgo(l.timestamp)}</div>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-3 pb-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">Audit log</h1>
          <p className="text-xs text-text-secondary">Every change made in the system, newest first. Entries can&apos;t be edited.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CommonDateRangeFilter value={range} onChange={resetPage(setRange)} />
          <CommonButton icon={Download} loading={exporting} onClick={handleExport} disabled={total === 0}>
            {exporting ? 'Exporting…' : 'Export CSV'}
          </CommonButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat icon={FileText} tone="primary" label="Events in range" value={logsQuery.isLoading ? null : total ?? logs.length} />
        <Stat icon={CalendarClock} tone="success" label="Events today" value={todayQuery.isLoading ? null : todayTotal ?? '—'} />
        <Stat
          icon={Activity}
          tone="violet"
          label={latest.id ? `Last activity · ${latest.actorName}` : 'Last activity'}
          value={logsQuery.isLoading && todayQuery.isLoading ? null : latest.timestamp ? timeAgo(latest.timestamp) : '—'}
        />
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-2.5 shadow-sm sm:flex-row sm:items-center">
        <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
          <CommonSelect
            aria-label="Filter by user"
            value={actorId}
            onChange={(e) => resetPage(setActorId)(e.target.value)}
            selectClassName="h-9 text-xs py-1.5"
            placeholder="All users"
            options={options.actors}
          />
          <CommonSelect
            aria-label="Filter by module"
            value={module}
            onChange={(e) => resetPage(setModule)(e.target.value)}
            selectClassName="h-9 text-xs py-1.5"
            placeholder="All modules"
            options={options.modules}
          />
          <CommonSelect
            aria-label="Filter by action"
            value={action}
            onChange={(e) => resetPage(setAction)(e.target.value)}
            selectClassName="h-9 text-xs py-1.5"
            placeholder="All actions"
            options={options.actions}
          />
        </div>
        {hasFilters && (
          <CommonButton variant="ghost" size="sm" icon={RotateCcw} onClick={clearFilters}>
            Clear
          </CommonButton>
        )}
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-semibold text-text-primary">
            Records{total !== null && <span className="font-normal text-text-secondary"> · {total}</span>}
          </h2>
          {logsQuery.isFetching && !logsQuery.isLoading && (
            <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Updating…
            </span>
          )}
        </div>

        {logsQuery.isError ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-error/30 bg-error-soft px-4 py-3 text-sm text-error">
            <span>Couldn&apos;t load the audit log.</span>
            <button type="button" onClick={() => logsQuery.refetch()} className="font-semibold underline">
              Try again
            </button>
          </div>
        ) : (
          <CommonTable
            loading={logsQuery.isLoading}
            rows={logs}
            rowKey="id"
            onRowClick={setSelected}
            caption="Audit log records"
            columns={columns}
            emptyState={
              <div className="rounded-xl border border-border bg-surface">
                <CommonEmptyState
                  icon={History}
                  title="No activity found"
                  description={hasFilters ? 'No entries match these filters. Try clearing them.' : 'Nothing was recorded in this date range.'}
                />
              </div>
            }
            pagination={{
              page,
              pageSize,
              total: total ?? (page - 1) * pageSize + logs.length + (logs.length === pageSize ? 1 : 0),
              onPageChange: setPage,
              onPageSizeChange: (n) => {
                setPageSize(n)
                setPage(1)
              },
            }}
          />
        )}
      </section>

      <AuditLogDetailDrawer log={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

/**
 * Filter values are free-form strings on the server, so the module/action
 * lists are built from values seen in responses (kept as you page around).
 */
function useFilterOptions(logs, usersRes) {
  const [seen, setSeen] = useState({ modules: [], actions: [], actors: {} })

  useEffect(() => {
    if (!logs.length) return
    setSeen((prev) => {
      const modules = new Set(prev.modules)
      const actions = new Set(prev.actions)
      const actors = { ...prev.actors }
      let changed = false
      for (const l of logs) {
        if (l.module && !modules.has(l.module)) {
          modules.add(l.module)
          changed = true
        }
        if (l.action && !actions.has(l.action)) {
          actions.add(l.action)
          changed = true
        }
        if (l.actorId && !actors[l.actorId]) {
          actors[l.actorId] = l.actorName
          changed = true
        }
      }
      return changed ? { modules: [...modules], actions: [...actions], actors } : prev
    })
  }, [logs])

  return useMemo(() => {
    const users = Array.isArray(usersRes?.data?.users) ? usersRes.data.users : Array.isArray(usersRes?.data) ? usersRes.data : []
    const actors = { ...seen.actors }
    for (const u of users) {
      const id = u._id || u.id
      if (id) actors[id] = u.name || u.email || id
    }
    const byLabel = (a, b) => a.label.localeCompare(b.label)
    return {
      actors: Object.entries(actors)
        .map(([value, label]) => ({ value, label }))
        .sort(byLabel),
      modules: seen.modules.map((m) => ({ value: m, label: moduleMeta(m).label })).sort(byLabel),
      actions: seen.actions.map((a) => ({ value: a, label: humanize(a) })).sort(byLabel),
    }
  }, [seen, usersRes])
}

function Stat({ icon: Icon, tone, label, value }) {
  const tones = {
    primary: 'bg-primary-soft text-primary',
    success: 'bg-success-soft text-success',
    violet: 'bg-violet-soft text-violet',
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        {value === null ? (
          <div className="hm-skeleton mb-1 h-6 w-12 rounded-md" aria-hidden />
        ) : (
          <div className="text-xl font-bold leading-tight tabular-nums text-text-primary">{value}</div>
        )}
        <div className="truncate text-xs text-text-secondary">{label}</div>
      </div>
    </div>
  )
}
