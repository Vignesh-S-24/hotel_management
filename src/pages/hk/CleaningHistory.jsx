import { useEffect, useState } from 'react'
import { Check, Clock, History, X } from 'lucide-react'
import CommonBadge from '../../components/common/CommonBadge'
import CommonButton from '../../components/common/CommonButton'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonPagination from '../../components/common/CommonPagination'
import { Skeleton } from '../../components/common/CommonLoader'
import { useCleaningHistory, useCleaningSession } from '../../hooks/cleaning/useCleaningHooks'
import {
  cleaningTypeLabel,
  formatDuration,
  humanize,
  readHistoryList,
  readHistoryTotal,
  sessionDurationSeconds,
  sessionId,
  sessionStatusTone,
} from './cleaningUtils'

const DEFAULT_PAGE_SIZE = 10
const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
]

const fmtDateTime = (v) =>
  v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'

export default function CleaningHistory({ roomId, roomNumber }) {
  const [scope, setScope] = useState('room')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [selectedHistoryId, setSelectedHistoryId] = useState(null)

  const roomScoped = scope === 'room' && Boolean(roomId)
  useEffect(() => setPage(1), [scope, status, roomId])

  // GET /cleaning/history?page&limit&roomId&status
  const { data: historyRes, isLoading, isFetching } = useCleaningHistory({
    page,
    limit: pageSize,
    roomId: roomScoped ? roomId : undefined,
    status: status || undefined,
  })
  const { data: sessionRes, isLoading: isSessionLoading } = useCleaningSession(selectedHistoryId)

  const sessions = readHistoryList(historyRes)
  const apiTotal = readHistoryTotal(historyRes)
  // Without a total from the API, allow one more page whenever this page is full.
  const total =
    apiTotal ?? (page - 1) * pageSize + sessions.length + (sessions.length === pageSize ? 1 : 0)
  const sessionDetail = sessionRes?.data || null

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
              <History className="h-4 w-4 text-primary" aria-hidden />
              Cleaning history
            </h2>
            <p className="text-xs text-text-secondary">
              {apiTotal !== null ? `${apiTotal} session${apiTotal === 1 ? '' : 's'}` : 'Your past cleaning sessions'}
              {roomScoped && roomNumber ? ` · Room ${roomNumber}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {roomId && (
              <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-xs font-medium">
                {[
                  { v: 'room', l: roomNumber ? `Room ${roomNumber}` : 'This room' },
                  { v: 'all', l: 'All rooms' },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => setScope(o.v)}
                    className={`rounded-md px-3 py-1.5 transition ${
                      scope === o.v ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-1">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.value || 'all'}
                  type="button"
                  onClick={() => setStatus(f.value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    status === f.value
                      ? 'bg-primary text-white'
                      : 'bg-surface-muted text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Clock className="h-8 w-8 text-text-secondary/50" aria-hidden />
              <p className="text-sm font-medium text-text-primary">No cleaning sessions yet</p>
              <p className="text-xs text-text-secondary">Sessions appear here after you start cleaning a room.</p>
            </div>
          ) : (
            <ul className={`space-y-2 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
              {sessions.map((item) => {
                const id = sessionId(item)
                const secs = sessionDurationSeconds(item)
                const done = item.checklist?.completedCount
                const totalItems = item.checklist?.totalCount
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setSelectedHistoryId(id)}
                      className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:border-primary/40 hover:bg-surface-muted/40"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-sm font-bold text-primary">
                        {item.room?.roomNumber || item.roomNumber || '—'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-text-primary">
                          Room {item.room?.roomNumber || item.roomNumber || '—'}
                          {item.cleaningType && (
                            <span className="font-normal text-text-secondary"> · {cleaningTypeLabel(item.cleaningType)}</span>
                          )}
                        </span>
                        <span className="block truncate text-xs text-text-secondary">
                          {fmtDateTime(item.startedAt || item.createdAt)}
                          {secs !== null && ` · ${formatDuration(secs)}`}
                          {typeof done === 'number' && typeof totalItems === 'number' && ` · ${done}/${totalItems} tasks`}
                        </span>
                      </span>
                      <CommonBadge tone={sessionStatusTone(item.status)}>{humanize(item.status || 'completed')}</CommonBadge>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

        </div>
        {(sessions.length > 0 || page > 1) && (
          <CommonPagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(n) => {
              setPageSize(n)
              setPage(1)
            }}
          />
        )}
      </section>

      <CommonDrawer
        open={Boolean(selectedHistoryId)}
        onClose={() => setSelectedHistoryId(null)}
        title="Cleaning session"
        footer={
          <CommonButton variant="secondary" onClick={() => setSelectedHistoryId(null)}>
            Close
          </CommonButton>
        }
      >
        {isSessionLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : sessionDetail ? (
          <SessionDetail session={sessionDetail} />
        ) : (
          <p className="text-sm text-text-secondary">No session details found.</p>
        )}
      </CommonDrawer>
    </>
  )
}

function SessionDetail({ session }) {
  const secs = sessionDurationSeconds(session)
  const items = session.checklist?.items || []
  const done = session.checklist?.completedCount ?? items.filter((i) => i.completed).length
  const totalItems = session.checklist?.totalCount ?? items.length

  const rows = [
    ['Room', `Room ${session.room?.roomNumber || session.roomNumber || '—'}${session.room?.floor !== undefined ? ` · Floor ${session.room.floor}` : ''}`],
    ['Housekeeper', session.housekeeper?.name || '—'],
    ['Cleaning type', cleaningTypeLabel(session.cleaningType) || '—'],
    ['Started', fmtDateTime(session.startedAt)],
    ['Finished', fmtDateTime(session.completedAt || session.endedAt)],
    ['Time taken', secs !== null ? formatDuration(secs) : '—'],
  ]

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <CommonBadge tone={sessionStatusTone(session.status)} dot>
          {humanize(session.status || '')}
        </CommonBadge>
        {totalItems > 0 && (
          <span className="text-xs font-medium text-text-secondary">
            {done}/{totalItems} tasks done
          </span>
        )}
      </div>

      <dl className="divide-y divide-border rounded-xl border border-border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 px-3 py-2.5">
            <dt className="text-text-secondary">{k}</dt>
            <dd className="text-right font-medium text-text-primary">{v}</dd>
          </div>
        ))}
      </dl>

      {items.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">Checklist</h3>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {items.map((item) => (
              <li key={item.code} className="flex items-start gap-2.5 px-3 py-2.5">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    item.completed ? 'bg-success text-white' : 'bg-error-soft text-error'
                  }`}
                >
                  {item.completed ? (
                    <Check className="h-3 w-3" strokeWidth={3} aria-label="Done" />
                  ) : (
                    <X className="h-3 w-3" strokeWidth={3} aria-label="Not done" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-text-primary">{item.label || item.code}</span>
                  {item.notes && <span className="block text-xs text-text-secondary">Note: {item.notes}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {session.notes && (
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-secondary">Notes</h3>
          <p className="rounded-xl border border-border bg-surface-muted p-3 text-text-primary">{session.notes}</p>
        </div>
      )}
    </div>
  )
}
