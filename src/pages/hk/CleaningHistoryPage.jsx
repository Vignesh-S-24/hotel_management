import { useMemo, useState } from 'react'
import { ChevronRight, CircleCheck, CirclePause, CirclePlay, History, Timer } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCleaningHistory } from '../../hooks/cleaning/useCleaningHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useUsers } from '../../hooks/users/useUsersHooks'
import { extractList, getId } from '../../utils/apiData'
import { ROLES } from '../../utils/constants'
import CommonBadge from '../../components/common/CommonBadge'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import { Skeleton } from '../../components/common/CommonLoader'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import Tabs from '../../components/shared/Tabs'
import CleaningSessionDrawer, { fmtDateTime } from './CleaningSessionDrawer'
import {
  CLEANING_TYPE_OPTIONS,
  cleaningTypeLabel,
  formatDurationText,
  humanize,
  readHistoryList,
  readHistoryTotal,
  sessionDurationSeconds,
  sessionId,
  sessionStatusTone,
} from './cleaningUtils'

const STATUSES = [
  { value: 'completed', label: 'Completed' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'paused', label: 'Paused' },
]

const TILE_TONES = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
}

function SummaryTile({ icon: Icon, label, value, hint, tone = 'primary', loading }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TILE_TONES[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-text-secondary">{label}</p>
        {loading ? <Skeleton className="mt-1.5 h-6 w-14" /> : <p className="text-xl font-semibold tabular-nums text-text-primary">{value}</p>}
        {hint && (loading ? <Skeleton className="mt-1.5 h-3 w-20" /> : <p className="truncate text-[11px] text-text-secondary">{hint}</p>)}
      </div>
    </div>
  )
}

function ChecklistCell({ session }) {
  const done = session.checklist?.completedCount
  const total = session.checklist?.totalCount
  if (typeof done !== 'number' || !total) return <span className="text-text-secondary">—</span>
  const pct = Math.round((done / total) * 100)
  return (
    <div className="flex min-w-[7rem] items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
        <div className={`h-full rounded-full ${pct === 100 ? 'bg-success' : 'bg-warning'}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[11px] tabular-nums text-text-secondary">
        {done}/{total}
      </span>
    </div>
  )
}

export default function CleaningHistoryPage() {
  const { user } = useAuth()
  const isManager = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  const [range, setRange] = useState(() => ({ preset: 'thisMonth', ...getPresetRange('thisMonth') }))
  const [status, setStatus] = useState('')
  const [roomId, setRoomId] = useState('')
  const [cleaningType, setCleaningType] = useState('')
  const [housekeeperId, setHousekeeperId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [openId, setOpenId] = useState(null)

  const withReset = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  // GET /cleaning/history?roomId&housekeeperId&cleaningType&status&fromDate&toDate&page&limit
  const scopeParams = useMemo(() => {
    const p = {}
    if (range.start) p.fromDate = range.start
    if (range.end) p.toDate = range.end
    if (roomId) p.roomId = roomId
    if (cleaningType) p.cleaningType = cleaningType
    if (housekeeperId) p.housekeeperId = housekeeperId
    return p
  }, [range.start, range.end, roomId, cleaningType, housekeeperId])

  const listQuery = useCleaningHistory(
    { ...scopeParams, ...(status ? { status } : {}), page, limit: pageSize },
    { placeholderData: (prev) => prev },
  )
  // Lightweight count queries (limit 1, read the total).
  const allCount = useCleaningHistory({ ...scopeParams, page: 1, limit: 1 })
  const completedCount = useCleaningHistory({ ...scopeParams, status: 'completed', page: 1, limit: 1 })
  const inProgressCount = useCleaningHistory({ ...scopeParams, status: 'in_progress', page: 1, limit: 1 })
  const pausedCount = useCleaningHistory({ ...scopeParams, status: 'paused', page: 1, limit: 1 })
  const counts = {
    all: readHistoryTotal(allCount.data) ?? 0,
    completed: readHistoryTotal(completedCount.data) ?? 0,
    in_progress: readHistoryTotal(inProgressCount.data) ?? 0,
    paused: readHistoryTotal(pausedCount.data) ?? 0,
  }
  const countsLoading = allCount.isLoading || completedCount.isLoading || inProgressCount.isLoading || pausedCount.isLoading

  const sessions = readHistoryList(listQuery.data)
  const total = readHistoryTotal(listQuery.data) ?? (page - 1) * pageSize + sessions.length + (sessions.length === pageSize ? 1 : 0)

  // Average time over the sessions on this page that have a duration.
  const avgSecs = useMemo(() => {
    const secs = sessions.filter((s) => s.status === 'completed').map(sessionDurationSeconds).filter((n) => typeof n === 'number')
    return secs.length ? secs.reduce((a, b) => a + b, 0) / secs.length : null
  }, [sessions])

  const { data: roomsRes } = useRooms()
  const roomOptions = useMemo(
    () =>
      extractList(roomsRes, 'rooms')
        .map((r) => ({ value: getId(r), label: `Room ${r.roomNumber || r.number}` }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    [roomsRes],
  )
  const { data: hkRes } = useUsers({ role: ROLES.HK }, { enabled: isManager })
  const hkOptions = useMemo(
    () => extractList(hkRes, 'users').map((u) => ({ value: getId(u), label: `${u.name}${u.employeeId ? ` · ${u.employeeId}` : ''}` })),
    [hkRes],
  )

  const statusTabs = [
    { value: '', label: 'All', count: countsLoading ? '…' : counts.all },
    ...STATUSES.map((s) => ({ value: s.value, label: s.label, count: countsLoading ? '…' : counts[s.value] })),
  ]
  const filtersActive = Boolean(roomId || cleaningType || housekeeperId)

  const columns = [
    {
      key: 'room',
      header: 'Room',
      primary: true,
      render: (s) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-bold tabular-nums text-primary">
            {s.room?.roomNumber || s.roomNumber || '—'}
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-text-primary">Room {s.room?.roomNumber || s.roomNumber || '—'}</p>
            <p className="text-[11px] text-text-secondary">
              {s.room?.floor !== undefined && s.room?.floor !== null ? `Floor ${s.room.floor}` : cleaningTypeLabel(s.cleaningType)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'cleaningType',
      header: 'Type',
      render: (s) => <span className="text-text-primary">{cleaningTypeLabel(s.cleaningType) || '—'}</span>,
    },
    ...(isManager
      ? [
          {
            key: 'housekeeper',
            header: 'Housekeeper',
            render: (s) => (
              <div className="min-w-0">
                <p className="truncate text-text-primary">{s.housekeeper?.name || '—'}</p>
                {s.housekeeper?.employeeId && <p className="text-[11px] text-text-secondary">{s.housekeeper.employeeId}</p>}
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'startedAt',
      header: 'Started',
      render: (s) => <span className="whitespace-nowrap tabular-nums text-text-primary">{fmtDateTime(s.startedAt || s.createdAt)}</span>,
    },
    {
      key: 'duration',
      header: 'Time taken',
      render: (s) => {
        const secs = sessionDurationSeconds(s)
        return <span className="font-medium tabular-nums text-text-primary">{formatDurationText(secs)}</span>
      },
    },
    { key: 'checklist', header: 'Checklist', render: (s) => <ChecklistCell session={s} /> },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <CommonBadge tone={sessionStatusTone(s.status)} dot>
          {humanize(s.status || 'completed')}
        </CommonBadge>
      ),
    },
    {
      key: 'open',
      header: '',
      className: 'w-10 text-right',
      mobile: false,
      render: () => <ChevronRight className="ml-auto h-4 w-4 text-text-secondary" aria-hidden />,
    },
  ]

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-text-primary sm:text-2xl">
            Cleaning history
          </h1>
          <p className="text-xs text-text-secondary sm:text-sm">
            {isManager ? 'Every cleaning session across rooms and housekeepers.' : 'Your past cleaning sessions, room by room.'}
          </p>
        </div>
        <CommonDateRangeFilter value={range} onChange={withReset(setRange)} />
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryTile icon={History} label="Sessions" value={counts.all} hint="In selected range" loading={countsLoading} />
        <SummaryTile
          icon={CircleCheck}
          tone="success"
          label="Completed"
          value={counts.completed}
          hint={counts.all ? `${Math.round((counts.completed / counts.all) * 100)}% of sessions` : '—'}
          loading={countsLoading}
        />
        <SummaryTile icon={CirclePlay} tone="info" label="In progress" value={counts.in_progress} hint="Being cleaned now" loading={countsLoading} />
        <SummaryTile
          icon={avgSecs !== null ? Timer : CirclePause}
          tone="warning"
          label={avgSecs !== null ? 'Avg. time (this page)' : 'Paused'}
          value={avgSecs !== null ? formatDurationText(avgSecs) : counts.paused}
          hint={avgSecs !== null ? `${counts.paused} paused` : 'Waiting to resume'}
          loading={countsLoading || listQuery.isLoading}
        />
      </div>

      {/* Status tabs + filters */}
      <div className="space-y-3">
        <Tabs tabs={statusTabs} value={status} onChange={withReset(setStatus)} />
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-full sm:w-44">
            <CommonSelect
              aria-label="Filter by room"
              placeholder="All rooms"
              value={roomId}
              onChange={(e) => withReset(setRoomId)(e.target.value)}
              options={roomOptions}
            />
          </div>
          <div className="w-full sm:w-48">
            <CommonSelect
              aria-label="Filter by cleaning type"
              placeholder="All cleaning types"
              value={cleaningType}
              onChange={(e) => withReset(setCleaningType)(e.target.value)}
              options={CLEANING_TYPE_OPTIONS}
            />
          </div>
          {isManager && (
            <div className="w-full sm:w-56">
              <CommonSelect
                aria-label="Filter by housekeeper"
                placeholder="All housekeepers"
                value={housekeeperId}
                onChange={(e) => withReset(setHousekeeperId)(e.target.value)}
                options={hkOptions}
              />
            </div>
          )}
          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setRoomId('')
                setCleaningType('')
                setHousekeeperId('')
                setPage(1)
              }}
              className="h-9 px-2 text-xs font-medium text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {listQuery.isError ? (
        <div className="card">
          <CommonEmptyState
            variant="error"
            title="Couldn't load cleaning history"
            description="Check your connection and try again."
          />
        </div>
      ) : (
        <div className={`transition-opacity ${listQuery.isFetching && !listQuery.isLoading ? 'opacity-60' : ''}`}>
          <CommonTable
            caption="Cleaning sessions"
            columns={columns}
            rows={sessions.map((s) => ({ ...s, id: sessionId(s) }))}
            rowKey="id"
            loading={listQuery.isLoading}
            onRowClick={(s) => setOpenId(s.id)}
            emptyState={
              <div className="card">
                <CommonEmptyState
                  icon={History}
                  title="No cleaning sessions found"
                  description={
                    filtersActive || status
                      ? 'Try a different status, room or date range.'
                      : 'Sessions appear here after a room is cleaned with the cleaning timer.'
                  }
                />
              </div>
            }
            pagination={{
              page,
              pageSize,
              total,
              onPageChange: setPage,
              onPageSizeChange: (n) => {
                setPageSize(n)
                setPage(1)
              },
            }}
          />
        </div>
      )}

      <CleaningSessionDrawer sessionId={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}
