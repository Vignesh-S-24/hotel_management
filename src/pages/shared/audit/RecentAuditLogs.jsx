import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { useAuditLogs } from '../../../hooks/auditLogs/useAuditLogsHooks'
import AuditLogDetailDrawer from './AuditLogDetailDrawer'
import { actionTone, humanize, initials, moduleMeta, normalizeLog, readLogList, timeAgo } from './auditUtils'

export default function RecentAuditLogs({ limit = 10 }) {
  const [selected, setSelected] = useState(null)
  const { data, isLoading, isError, refetch } = useAuditLogs({ page: 1, limit })
  const logs = readLogList(data).map(normalizeLog)

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-text-primary">Latest activity</h2>
        <Link to="/app/audit-log" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          Full audit log <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {isLoading ? (
        <ul className="divide-y divide-border" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="hm-skeleton h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <div className="hm-skeleton h-3 w-2/3 rounded" />
                <div className="hm-skeleton h-2.5 w-1/3 rounded" />
              </div>
            </li>
          ))}
        </ul>
      ) : isError ? (
        <div className="flex items-center justify-between px-4 py-3 text-sm text-error">
          Couldn&apos;t load activity.
          <button type="button" onClick={() => refetch()} className="font-semibold underline">
            Try again
          </button>
        </div>
      ) : !logs.length ? (
        <CommonEmptyState compact title="No activity yet" />
      ) : (
        <ul className="divide-y divide-border">
          {logs.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setSelected(l)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-surface-muted/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
                  {initials(l.actorName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-text-primary">
                    {l.description || `${humanize(l.action)} · ${moduleMeta(l.module).label}`}
                  </div>
                  <div className="truncate text-[11px] text-text-secondary">
                    {l.actorName} · {moduleMeta(l.module).label} · {timeAgo(l.timestamp)}
                  </div>
                </div>
                <CommonBadge tone={actionTone(l.action)}>{humanize(l.action)}</CommonBadge>
              </button>
            </li>
          ))}
        </ul>
      )}

      <AuditLogDetailDrawer log={selected} onClose={() => setSelected(null)} />
    </section>
  )
}
