import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonBadge from '../../../components/common/CommonBadge'
import { useAuditLog } from '../../../hooks/auditLogs/useAuditLogsHooks'
import {
  actionTone,
  diffFields,
  formatDateTime,
  formatValue,
  humanize,
  roleLabel,
  initials,
  moduleMeta,
  normalizeLog,
  timeAgo,
} from './auditUtils'

export default function AuditLogDetailDrawer({ log, onClose }) {
  const { data, isLoading } = useAuditLog(log?.id, { enabled: Boolean(log?.id) })
  const full = data?.data ? normalizeLog(data.data) : log

  return (
    <CommonDrawer
      open={Boolean(log)}
      onClose={onClose}
      title="Audit entry"
      description={full ? formatDateTime(full.timestamp) : undefined}
      width="sm:max-w-lg"
    >
      {full && <DetailBody log={full} refreshing={isLoading} />}
    </CommonDrawer>
  )
}

function DetailBody({ log, refreshing }) {
  const [showRaw, setShowRaw] = useState(false)
  const mod = moduleMeta(log.module)
  const ModIcon = mod.icon
  const changes = diffFields(log)
  const metadata = log.metadata ? Object.entries(log.metadata).filter(([k]) => !['ip', 'userAgent'].includes(k)) : []

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/60 p-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
          {initials(log.actorName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-text-primary">{log.actorName}</div>
          <div className="truncate text-xs text-text-secondary">
            {[log.actorRole && roleLabel(log.actorRole), log.actorEmail].filter(Boolean).join(' · ') || '—'}
          </div>
        </div>
        <span className="shrink-0 text-xs text-text-secondary">{timeAgo(log.timestamp)}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CommonBadge tone={actionTone(log.action)} dot>
          {humanize(log.action)}
        </CommonBadge>
        <CommonBadge tone={mod.tone}>
          <ModIcon className="h-3 w-3" aria-hidden /> {mod.label}
        </CommonBadge>
        {refreshing && <span className="text-xs text-text-secondary">Loading full record…</span>}
      </div>

      {log.description && <p className="text-sm leading-relaxed text-text-primary">{log.description}</p>}

      <dl className="divide-y divide-border rounded-xl border border-border text-sm">
        <Row label="When" value={formatDateTime(log.timestamp)} />
        {(log.entityType || log.entityId) && (
          <Row
            label="Record"
            value={[log.entityType && humanize(log.entityType), log.entityLabel].filter(Boolean).join(' · ') || '—'}
            sub={log.entityId}
          />
        )}
        {log.ip && <Row label="IP address" value={log.ip} mono />}
        {log.userAgent && <Row label="Device" value={log.userAgent} small />}
        <Row label="Entry ID" value={log.id || '—'} mono small />
      </dl>

      {changes.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">What changed</h3>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-muted text-[11px] uppercase tracking-wide text-text-secondary">
                <tr>
                  <th className="px-3 py-2 font-semibold">Field</th>
                  <th className="px-3 py-2 font-semibold">Before</th>
                  <th className="px-3 py-2 font-semibold">After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {changes.map((c) => (
                  <tr key={c.field} className="align-top">
                    <td className="px-3 py-2 font-medium text-text-primary">{humanize(c.field)}</td>
                    <td className={`break-all px-3 py-2 ${c.from === undefined || c.from === null || c.from === '' ? 'text-text-secondary' : 'text-error line-through decoration-error/40'}`}>
                      {formatValue(c.from)}
                    </td>
                    <td className="break-all px-3 py-2 font-medium text-success">{formatValue(c.to)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {metadata.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">Details</h3>
          <dl className="divide-y divide-border rounded-xl border border-border text-sm">
            {metadata.map(([k, v]) => (
              <Row key={k} label={humanize(k)} value={formatValue(v)} small />
            ))}
          </dl>
        </section>
      )}

      <section>
        <button
          type="button"
          onClick={() => setShowRaw((s) => !s)}
          className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"
          aria-expanded={showRaw}
        >
          <ChevronDown className={`h-3.5 w-3.5 transition ${showRaw ? 'rotate-180' : ''}`} aria-hidden />
          {showRaw ? 'Hide' : 'Show'} raw record
        </button>
        {showRaw && (
          <pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-surface-muted p-3 text-[11px] leading-relaxed text-text-primary">
            {JSON.stringify(log.raw, null, 2)}
          </pre>
        )}
      </section>
    </div>
  )
}

function Row({ label, value, sub, mono = false, small = false }) {
  return (
    <div className="flex gap-3 px-3 py-2.5">
      <dt className="w-24 shrink-0 text-xs text-text-secondary">{label}</dt>
      <dd className={`min-w-0 flex-1 break-words text-text-primary ${mono ? 'font-mono' : 'font-medium'} ${small ? 'text-xs' : ''}`}>
        {value}
        {sub && <div className="truncate font-mono text-[11px] font-normal text-text-secondary">{sub}</div>}
      </dd>
    </div>
  )
}
