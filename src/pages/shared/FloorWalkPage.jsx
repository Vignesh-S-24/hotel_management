import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  CircleDashed,
  ClipboardCheck,
  ClipboardList,
  DoorOpen,
  FileText,
  Paperclip,
  Plus,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../utils/constants'
import { extractItem, extractList, extractTotal, getId } from '../../utils/apiData'
import { formatDate, formatTime } from '../../utils/formatDate'
import { useCreateFloorWalk, useFloorWalk, useFloorWalks } from '../../hooks/floorWalk/useFloorWalkHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonSelect from '../../components/common/CommonSelect'
import CommonPagination from '../../components/common/CommonPagination'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import { Skeleton } from '../../components/common/CommonLoader'
import Tabs from '../../components/shared/Tabs'
import RecordFloorWalkModal from './floor-walk/RecordFloorWalkModal'
import {
  INSPECTION_TYPES,
  OVERALL_STATUSES,
  floorLabel,
  labelOf,
  normalizeFloorWalk,
  statusToneOf,
} from './floor-walk/floorWalkUtils'

const TILE_TONES = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-error-soft text-error',
}

const checklistScore = (checklist) => {
  const total = checklist.length
  const passed = checklist.filter((c) => c.passed).length
  return { total, passed, percent: total ? Math.round((passed / total) * 100) : null }
}

const placeOf = (fw) => [floorLabel(fw.floor), fw.location].filter(Boolean).join(' · ') || 'Floor walk'

/* ------------------------------------------------------------------ */
/* Summary tiles                                                       */
/* ------------------------------------------------------------------ */

function SummaryTile({ icon: Icon, label, value, hint, tone = 'primary', loading }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TILE_TONES[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-text-secondary">{label}</p>
        {loading ? (
          <Skeleton className="mt-1.5 h-6 w-14" />
        ) : (
          <p className="text-xl font-semibold tabular-nums text-text-primary">{value}</p>
        )}
        {hint && !loading && <p className="truncate text-[11px] text-text-secondary">{hint}</p>}
        {hint && loading && <Skeleton className="mt-1.5 h-3 w-20" />}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Inspection card + skeleton                                          */
/* ------------------------------------------------------------------ */

// Status shown in the card footer: label + outlined circle icon.
const STATUS_ICON = {
  success: { icon: CheckCircle2, className: 'text-success' },
  warning: { icon: AlertCircle, className: 'text-warning' },
  error: { icon: XCircle, className: 'text-error' },
  neutral: { icon: CircleDashed, className: 'text-text-secondary' },
}

function FloorWalkCard({ fw, onOpen, selected }) {
  const tone = statusToneOf(fw.overallStatus)
  const score = checklistScore(fw.checklist)
  const { icon: StatusIcon, className: statusClass } = STATUS_ICON[tone] || STATUS_ICON.neutral
  const subtitle = [floorLabel(fw.floor), labelOf(INSPECTION_TYPES, fw.inspectionType), fw.roomNumber ? `Room ${fw.roomNumber}` : '']
    .filter(Boolean)
    .join(' · ')
  const facts = [
    score.total > 0 ? `${score.passed}/${score.total} checks passed` : '',
    fw.issuesFound.length > 0 ? `${fw.issuesFound.length} issue${fw.issuesFound.length === 1 ? '' : 's'} found` : '',
  ].filter(Boolean)

  return (
    <button
      type="button"
      onClick={() => onOpen(fw.id)}
      aria-pressed={selected}
      className={`group flex h-full w-full flex-col rounded-2xl border bg-surface p-5 text-left transition sm:p-6 focus-visible:outline-2 focus-visible:outline-offset-2 ${
        selected ? 'border-primary shadow-md ring-1 ring-primary/30' : 'border-border hover:border-primary/40 hover:shadow-md'
      }`}
    >
      {/* Icon + title */}
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-soft text-violet">
          {fw.roomNumber ? <DoorOpen className="h-6 w-6" aria-hidden /> : <Building2 className="h-6 w-6" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-text-primary">{fw.location || 'Floor walk'}</h3>
          {subtitle && <p className="mt-0.5 truncate text-sm font-medium text-text-secondary">{subtitle}</p>}
        </div>
      </div>

      {/* Description */}
      <p className="mt-4 line-clamp-3 text-sm leading-6 text-text-secondary">
        {fw.observations || 'No observations recorded.'}
      </p>
      {facts.length > 0 && (
        <p className={`mt-1.5 text-xs font-medium ${fw.issuesFound.length > 0 ? 'text-error' : 'text-text-secondary'}`}>
          {facts.join(' · ')}
        </p>
      )}

      <span className="mt-4 text-sm font-medium text-primary group-hover:underline">View inspection</span>

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <span className="min-w-0 truncate text-xs text-text-secondary">
          {fw.inspectedBy}
          {fw.inspectedAt ? ` · ${formatDate(fw.inspectedAt)}, ${formatTime(fw.inspectedAt)}` : ''}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-text-primary">
          {labelOf(OVERALL_STATUSES, fw.overallStatus)}
          <StatusIcon className={`h-5 w-5 ${statusClass}`} aria-hidden />
        </span>
      </div>
    </button>
  )
}

function FloorWalkCardSkeleton() {
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-hidden>
      <div className="flex items-start gap-4">
        <Skeleton className="h-12 w-12 rounded-xl" />
        <div className="flex-1 space-y-2 pt-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <Skeleton className="mt-5 h-3.5 w-28" />
      <div className="mt-6 flex items-center justify-between">
        <Skeleton className="h-3 w-32" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-5 w-5 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Detail drawer body + skeleton                                       */
/* ------------------------------------------------------------------ */

function SectionTitle({ icon: Icon, children, count }) {
  return (
    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-primary">
      <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
      {children}
      {count !== undefined && <span className="font-normal normal-case text-text-secondary">({count})</span>}
    </h4>
  )
}

function FloorWalkDetail({ fw }) {
  const tone = statusToneOf(fw.overallStatus)
  const score = checklistScore(fw.checklist)

  return (
    <div className="space-y-5">
      {/* Score hero */}
      <div className="card flex items-center gap-4 p-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90" aria-hidden>
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-surface-muted" />
            {score.percent !== null && (
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                strokeWidth="3.5"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={`${score.percent} 100`}
                className={tone === 'success' ? 'stroke-success' : tone === 'warning' ? 'stroke-warning' : tone === 'error' ? 'stroke-error' : 'stroke-border'}
              />
            )}
          </svg>
          <span className="absolute text-sm font-semibold tabular-nums text-text-primary">
            {score.percent === null ? '—' : `${score.percent}%`}
          </span>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <CommonBadge tone={tone} dot>
            {labelOf(OVERALL_STATUSES, fw.overallStatus)}
          </CommonBadge>
          <p className="text-sm font-semibold text-text-primary">
            {score.percent === null ? 'No checklist recorded' : `${score.passed} of ${score.total} checks passed`}
          </p>
          <p className="text-xs text-text-secondary">
            {labelOf(INSPECTION_TYPES, fw.inspectionType)} inspection
          </p>
        </div>
      </div>

      {/* Facts */}
      <dl className="grid grid-cols-2 gap-2.5">
        {[
          ['Floor', floorLabel(fw.floor) || '—'],
          ['Location', fw.location || '—'],
          ['Room', fw.roomNumber ? `Room ${fw.roomNumber}` : '—'],
          ['Inspected by', fw.inspectedBy],
          ['Date', fw.inspectedAt ? formatDate(fw.inspectedAt) : '—'],
          ['Time', fw.inspectedAt ? formatTime(fw.inspectedAt) : '—'],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-xl border border-border bg-surface-muted p-2.5">
            <dt className="text-[10px] text-text-secondary">{label}</dt>
            <dd className="mt-0.5 break-words text-xs font-semibold text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Checklist */}
      {fw.checklist.length > 0 && (
        <section>
          <SectionTitle icon={ClipboardCheck} count={fw.checklist.length}>
            Checklist
          </SectionTitle>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {fw.checklist.map((c, idx) => (
              <li key={idx} className="flex items-start gap-2.5 px-3 py-2.5">
                {c.passed ? (
                  <CheckCircle2 className="mt-px h-4 w-4 shrink-0 text-success" aria-label="Passed" />
                ) : (
                  <XCircle className="mt-px h-4 w-4 shrink-0 text-error" aria-label="Failed" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-text-primary">{c.item}</p>
                  {c.notes && <p className="mt-0.5 text-[11px] text-text-secondary">{c.notes}</p>}
                </div>
                <span className={`shrink-0 text-[11px] font-medium ${c.passed ? 'text-success' : 'text-error'}`}>
                  {c.passed ? 'Pass' : 'Fail'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Observations */}
      <section>
        <SectionTitle icon={FileText}>Observations</SectionTitle>
        <p className="rounded-xl border border-border bg-surface-muted p-3 text-xs leading-5 text-text-secondary">
          {fw.observations || 'No observations recorded.'}
        </p>
      </section>

      {/* Issues */}
      {fw.issuesFound.length > 0 && (
        <section>
          <SectionTitle icon={AlertTriangle} count={fw.issuesFound.length}>
            Issues found
          </SectionTitle>
          <ul className="space-y-1.5">
            {fw.issuesFound.map((issue, idx) => (
              <li key={idx} className="flex items-start gap-2 rounded-lg bg-error-soft px-3 py-2 text-xs text-error">
                <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Attachments */}
      {fw.attachments.length > 0 && (
        <section>
          <SectionTitle icon={Paperclip} count={fw.attachments.length}>
            Attachments
          </SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {fw.attachments.map((a, idx) =>
              a.mimeType?.startsWith('image/') ? (
                <a key={idx} href={a.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-border">
                  <img src={a.url} alt={a.filename || 'Floor walk attachment'} className="aspect-square w-full object-cover" />
                </a>
              ) : (
                <a
                  key={idx}
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-border p-2 text-center text-[11px] text-primary hover:bg-surface-muted"
                >
                  <Paperclip className="h-4 w-4" aria-hidden />
                  <span className="line-clamp-2 break-all">{a.filename || 'File'}</span>
                </a>
              ),
            )}
          </div>
        </section>
      )}
    </div>
  )
}

function FloorWalkDetailSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading inspection">
      <div className="card flex items-center gap-4 p-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 rounded-lg" />
        ))}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function FloorWalkPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [range, setRange] = useState(() => ({ preset: 'thisMonth', ...getPresetRange('thisMonth') }))
  const [status, setStatus] = useState('')
  const [inspectionType, setInspectionType] = useState('')
  const [floor, setFloor] = useState('')
  const [showLogModal, setShowLogModal] = useState(false)
  const [detailId, setDetailId] = useState(null)

  const canLog = user?.role === ROLES.SUPERVISOR || user?.role === ROLES.OWNER

  // Filters shared by the list and the status counts (everything except status + paging).
  const scopeParams = useMemo(() => {
    const params = {}
    if (range.start) params.fromDate = range.start
    if (range.end) params.toDate = range.end
    if (inspectionType) params.inspectionType = inspectionType
    if (floor) params.floor = Number(floor)
    return params
  }, [range.start, range.end, inspectionType, floor])

  const listParams = useMemo(
    () => ({ ...scopeParams, ...(status ? { overallStatus: status } : {}), page, limit: pageSize }),
    [scopeParams, status, page, pageSize],
  )

  const listQuery = useFloorWalks(listParams, { placeholderData: (prev) => prev })
  // Lightweight count queries: limit 1, read meta.total.
  const allCount = useFloorWalks({ ...scopeParams, page: 1, limit: 1 })
  const passedCount = useFloorWalks({ ...scopeParams, overallStatus: 'passed', page: 1, limit: 1 })
  const attentionCount = useFloorWalks({ ...scopeParams, overallStatus: 'attention_needed', page: 1, limit: 1 })
  const failedCount = useFloorWalks({ ...scopeParams, overallStatus: 'failed', page: 1, limit: 1 })

  const { data: roomsRes } = useRooms()
  const createMutation = useCreateFloorWalk()
  const detailQuery = useFloorWalk(detailId)

  const inspections = useMemo(
    () => extractList(listQuery.data, 'inspections', 'floorWalks', 'floorWalk').map(normalizeFloorWalk),
    [listQuery.data],
  )
  const total = extractTotal(listQuery.data, inspections.length)

  const counts = {
    all: extractTotal(allCount.data, 0),
    passed: extractTotal(passedCount.data, 0),
    attention_needed: extractTotal(attentionCount.data, 0),
    failed: extractTotal(failedCount.data, 0),
  }
  const countsLoading = allCount.isLoading || passedCount.isLoading || attentionCount.isLoading || failedCount.isLoading
  const passRate = counts.all ? Math.round((counts.passed / counts.all) * 100) : 0

  const rooms = useMemo(
    () =>
      extractList(roomsRes, 'rooms').map((r) => ({
        ...r,
        id: getId(r),
        number: r.roomNumber || r.number,
      })),
    [roomsRes],
  )

  const floors = useMemo(() => {
    const set = new Set(rooms.map((r) => Number(r.floor)).filter((f) => Number.isFinite(f)))
    const list = [...set].sort((a, b) => a - b)
    return list.length ? list : [1, 2, 3]
  }, [rooms])

  const detail = useMemo(() => {
    const raw = extractItem(detailQuery.data, 'inspection', 'floorWalk')
    return raw && getId(raw) ? normalizeFloorWalk(raw) : null
  }, [detailQuery.data])

  const withReset = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const hasFilters = Boolean(status || inspectionType || floor)
  const clearFilters = () => {
    setStatus('')
    setInspectionType('')
    setFloor('')
    setPage(1)
  }

  const onSubmitFloorWalk = async (data) => {
    const issues = (data.issuesFound || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    try {
      await createMutation.mutateAsync({
        inspectionType: data.inspectionType,
        floor: Number(data.floor),
        location: data.location,
        ...(data.roomId ? { roomId: data.roomId } : {}),
        checklist: data.checklist.map((c) => ({ item: c.item, passed: c.passed, notes: c.notes || '' })),
        observations: data.observations,
        issuesFound: issues,
        attachments: [],
        overallStatus: data.overallStatus,
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const statusTabs = [
    { value: '', label: 'All', count: countsLoading ? '…' : counts.all },
    ...OVERALL_STATUSES.map((s) => ({ value: s.value, label: s.label, count: countsLoading ? '…' : counts[s.value] })),
  ]

  const showSkeleton = listQuery.isLoading
  const isRefetching = listQuery.isFetching && !listQuery.isLoading

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-text-primary sm:text-2xl">Floor Walk Inspections</h1>
          <p className="text-xs text-text-secondary sm:text-sm">
            Routine checks of corridors, lobbies and common areas, floor by floor.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CommonDateRangeFilter value={range} onChange={withReset(setRange)} />
          {canLog && (
            <CommonButton icon={Plus} onClick={() => setShowLogModal(true)}>
              Record Floor Walk
            </CommonButton>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryTile icon={ClipboardList} label="Inspections" value={counts.all} hint="In selected range" loading={countsLoading} />
        <SummaryTile
          icon={CheckCircle2}
          tone="success"
          label="Passed"
          value={counts.passed}
          hint={`${passRate}% pass rate`}
          loading={countsLoading}
        />
        <SummaryTile
          icon={AlertTriangle}
          tone="warning"
          label="Needs attention"
          value={counts.attention_needed}
          hint="Follow-up required"
          loading={countsLoading}
        />
        <SummaryTile icon={XCircle} tone="error" label="Failed" value={counts.failed} hint="Below standard" loading={countsLoading} />
      </div>

      {/* Status tabs + filters */}
      <div className="space-y-3">
        <Tabs tabs={statusTabs} value={status} onChange={withReset(setStatus)} />
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-full sm:w-48">
            <CommonSelect
              aria-label="Inspection type"
              value={inspectionType}
              onChange={(e) => withReset(setInspectionType)(e.target.value)}
              options={[{ value: '', label: 'All inspection types' }, ...INSPECTION_TYPES]}
            />
          </div>
          <div className="w-full sm:w-40">
            <CommonSelect
              aria-label="Floor"
              value={floor}
              onChange={(e) => withReset(setFloor)(e.target.value)}
              options={[{ value: '', label: 'All floors' }, ...floors.map((f) => ({ value: String(f), label: floorLabel(f) }))]}
            />
          </div>
          {hasFilters && (
            <CommonButton variant="ghost" onClick={clearFilters}>
              Clear filters
            </CommonButton>
          )}
          {!showSkeleton && (
            <p className="ml-auto text-xs text-text-secondary" aria-live="polite">
              {isRefetching ? 'Updating…' : `${total} inspection${total === 1 ? '' : 's'}`}
            </p>
          )}
        </div>
      </div>

      {/* List */}
      {showSkeleton ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading floor walks">
          {Array.from({ length: 6 }, (_, i) => (
            <FloorWalkCardSkeleton key={i} />
          ))}
        </div>
      ) : listQuery.isError ? (
        <div className="card">
          <CommonEmptyState
            variant="error"
            title="Couldn't load floor walks"
            description="Check your connection and try again."
            action={
              <CommonButton variant="secondary" onClick={() => listQuery.refetch()}>
                Retry
              </CommonButton>
            }
          />
        </div>
      ) : inspections.length === 0 ? (
        <div className="card">
          <CommonEmptyState
            icon={ClipboardCheck}
            title={hasFilters ? 'No inspections match these filters' : 'No floor walks in this period'}
            description={hasFilters ? 'Try clearing the filters or choosing a wider date range.' : 'Record a floor walk to start tracking common-area standards.'}
            action={
              hasFilters ? (
                <CommonButton variant="secondary" onClick={clearFilters}>
                  Clear filters
                </CommonButton>
              ) : canLog ? (
                <CommonButton icon={Plus} onClick={() => setShowLogModal(true)}>
                  Record Floor Walk
                </CommonButton>
              ) : null
            }
          />
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3 ${isRefetching ? 'opacity-60' : ''}`}
        >
          {inspections.map((fw) => (
            <FloorWalkCard key={fw.id} fw={fw} onOpen={setDetailId} selected={detailId === fw.id} />
          ))}
        </div>
      )}

      {total > 0 && !showSkeleton && (
        <CommonPagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      )}

      {/* Detail drawer — GET /floor-walk/{id} */}
      <CommonDrawer
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title={detail ? placeOf(detail) : 'Floor walk inspection'}
        description={
          detail?.inspectedAt ? `${formatDate(detail.inspectedAt)} · ${formatTime(detail.inspectedAt)}` : undefined
        }
        width="sm:max-w-lg"
        footer={
          <CommonButton variant="secondary" onClick={() => setDetailId(null)}>
            Close
          </CommonButton>
        }
      >
        {detailQuery.isError ? (
          <CommonEmptyState
            variant="error"
            compact
            title="Couldn't load this inspection"
            action={
              <CommonButton variant="secondary" onClick={() => detailQuery.refetch()}>
                Retry
              </CommonButton>
            }
          />
        ) : detailQuery.isLoading || !detail ? (
          <FloorWalkDetailSkeleton />
        ) : (
          <FloorWalkDetail fw={detail} />
        )}
      </CommonDrawer>

      <RecordFloorWalkModal
        open={showLogModal}
        onClose={() => setShowLogModal(false)}
        floors={floors}
        rooms={rooms}
        onSubmitFloorWalk={onSubmitFloorWalk}
      />
    </div>
  )
}
