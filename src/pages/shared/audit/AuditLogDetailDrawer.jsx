import { useState } from 'react'
import {
  Braces,
  Check,
  ChevronDown,
  Copy,
  Database,
  FileDiff,
  UserRound,
  Monitor,
  Server,
  ShieldCheck,
  ShieldX,
  Smartphone,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useAuditLog } from '../../../hooks/auditLogs/useAuditLogsHooks'
import { extractItem } from '../../../utils/apiData'
import {
  actionTone,
  describeLog,
  diffFields,
  formatDateTime,
  formatValue,
  humanize,
  initials,
  moduleMeta,
  normalizeLog,
  parseUserAgent,
  roleLabel,
  timeAgo,
} from './auditUtils'

// Shown in their own sections, so left out of "Other details".
const KNOWN_META = new Set(['ip', 'userAgent', 'requestId', 'method', 'path', 'url'])

const METHOD_TONES = { GET: 'info', POST: 'success', PUT: 'warning', PATCH: 'warning', DELETE: 'error' }

/* ---------- small pieces ---------- */

function CopyButton({ value, label = 'Copy' }) {
  const [copied, setCopied] = useState(false)
  if (!value) return null
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(String(value))
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="shrink-0 rounded-md p-1 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
      title={copied ? 'Copied' : label}
      aria-label={copied ? 'Copied' : label}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-success" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
    </button>
  )
}

function Section({ icon: Icon, title, right, children }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
          <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
          {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  )
}

function Row({ label, children, copy }) {
  return (
    <div className="flex items-start gap-3 px-3 py-2.5">
      <dt className="w-24 shrink-0 pt-0.5 text-xs text-text-secondary">{label}</dt>
      <dd className="flex min-w-0 flex-1 items-start justify-between gap-2 text-xs text-text-primary">
        <div className="min-w-0 break-words">{children}</div>
        {copy && <CopyButton value={copy} label={`Copy ${label.toLowerCase()}`} />}
      </dd>
    </div>
  )
}

const RowSkeleton = ({ w = 'w-40' }) => (
  <div className="flex items-center gap-3 px-3 py-3">
    <Skeleton className="h-3 w-20 shrink-0" />
    <Skeleton className={`h-3 ${w}`} />
  </div>
)

/* ---------- body ---------- */

function DetailBody({ log }) {
  const [showUa, setShowUa] = useState(false)

  const mod = moduleMeta(log.module)
  const ModIcon = mod.icon
  const tone = actionTone(log.action)
  const failed = tone === 'error' || /fail/i.test(log.action)
  const changes = diffFields(log)
  const ua = parseUserAgent(log.userAgent)
  const DeviceIcon = ua?.device === 'Mobile' || ua?.device === 'Tablet' ? Smartphone : Monitor
  const otherMeta = log.metadata ? Object.entries(log.metadata).filter(([k]) => !KNOWN_META.has(k)) : []
  const ownRecord = log.entityId && log.actorId && log.entityId === log.actorId
  const hasRequest = log.method || log.path || log.ip || log.userAgent || log.requestId

  return (
    <div className="space-y-5">
      {/* Event summary */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              failed ? 'bg-error-soft text-error' : 'bg-success-soft text-success'
            }`}
          >
            {failed ? <ShieldX className="h-5 w-5" aria-hidden /> : <ShieldCheck className="h-5 w-5" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <CommonBadge tone={tone} dot>
                {humanize(log.action)}
              </CommonBadge>
              <CommonBadge tone={mod.tone}>
                <ModIcon className="h-3 w-3" aria-hidden /> {mod.label}
              </CommonBadge>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-text-primary">{log.description || describeLog(log)}</p>
            <p className="mt-1 text-xs text-text-secondary">
              {formatDateTime(log.timestamp)} · {timeAgo(log.timestamp)}
            </p>
          </div>
        </div>
      </div>

      {/* Actor */}
      <Section icon={UserRound} title="Performed by">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
            {initials(log.actorName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text-primary">{log.actorName}</p>
            <p className="truncate text-xs text-text-secondary">
              {[log.actorEmployeeId && `ID ${log.actorEmployeeId}`, log.actorEmail].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
          {log.actorRole && <CommonBadge tone="neutral">{roleLabel(log.actorRole)}</CommonBadge>}
        </div>
      </Section>

      {/* Affected record */}
      {(log.entityType || log.entityId) && (
        <Section icon={Database} title="Affected record">
          <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
            <Row label="Type">
              <span className="font-medium">{humanize(log.entityType) || '—'}</span>
              {log.entityLabel && <span className="text-text-secondary"> · {log.entityLabel}</span>}
              {ownRecord && (
                <CommonBadge tone="neutral" className="ml-2">
                  Own account
                </CommonBadge>
              )}
            </Row>
            {log.entityId && (
              <Row label="Record ID" copy={log.entityId}>
                <span className="font-mono">{log.entityId}</span>
              </Row>
            )}
          </dl>
        </Section>
      )}

      {/* Request */}
      <Section icon={Server} title="Request">
        {!hasRequest ? (
          <p className="rounded-xl bg-surface-muted px-3 py-3 text-xs text-text-secondary">No request details recorded.</p>
        ) : (
          <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
            {(log.method || log.path) && (
              <Row label="Endpoint" copy={log.path}>
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  {log.method && (
                    <CommonBadge tone={METHOD_TONES[String(log.method).toUpperCase()] || 'neutral'} className="font-mono">
                      {String(log.method).toUpperCase()}
                    </CommonBadge>
                  )}
                  <span className="break-all font-mono">{log.path}</span>
                </span>
              </Row>
            )}
            {log.ip && (
              <Row label="IP address" copy={log.ip}>
                <span className="font-mono">{log.ip}</span>
              </Row>
            )}
            {ua && (
              <Row label="Device">
                <button
                  type="button"
                  onClick={() => setShowUa((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-left font-medium hover:text-primary"
                  aria-expanded={showUa}
                >
                  <DeviceIcon className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
                  {ua.browser} · {ua.os} · {ua.device}
                  <ChevronDown className={`h-3.5 w-3.5 text-text-secondary transition-transform ${showUa ? 'rotate-180' : ''}`} aria-hidden />
                </button>
                {showUa && (
                  <p className="mt-1.5 break-all rounded-md bg-surface-muted px-2 py-1.5 font-mono text-[11px] text-text-secondary">
                    {log.userAgent}
                  </p>
                )}
              </Row>
            )}
            {log.requestId && (
              <Row label="Request ID" copy={log.requestId}>
                <span className="break-all font-mono text-text-secondary">{log.requestId}</span>
              </Row>
            )}
          </dl>
        )}
      </Section>

      {/* Changes */}
      <Section
        icon={FileDiff}
        title="What changed"
        right={changes.length > 0 && <span className="text-[11px] text-text-secondary">{changes.length} fields</span>}
      >
        {changes.length === 0 ? (
          <p className="rounded-xl bg-surface-muted px-3 py-3 text-xs text-text-secondary">No data was changed by this event.</p>
        ) : (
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
                {changes.map((c) => {
                  const emptyFrom = c.from === undefined || c.from === null || c.from === ''
                  return (
                    <tr key={c.field} className="align-top">
                      <td className="px-3 py-2 font-medium text-text-primary">{humanize(c.field)}</td>
                      <td className={`break-all px-3 py-2 ${emptyFrom ? 'text-text-secondary' : 'bg-error-soft/50 text-error line-through decoration-error/40'}`}>
                        {formatValue(c.from)}
                      </td>
                      <td className="break-all bg-success-soft/50 px-3 py-2 font-medium text-success">{formatValue(c.to)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* Other metadata */}
      {otherMeta.length > 0 && (
        <Section icon={Braces} title="Other details">
          <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
            {otherMeta.map(([k, v]) => (
              <Row key={k} label={humanize(k)}>
                <span className="break-all">{formatValue(v)}</span>
              </Row>
            ))}
          </dl>
        </Section>
      )}

    </div>
  )
}

/** Mirrors DetailBody section by section while GET /audit-logs/:id loads. */
function DetailSkeleton() {
  const title = (w) => <Skeleton className={`h-4 ${w}`} />
  return (
    <div className="space-y-5" role="status" aria-label="Loading audit entry">
      {/* Summary */}
      <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-card">
        <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-40" />
        </div>
      </div>

      {/* Performed by */}
      <div className="space-y-2">
        {title('w-28')}
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </div>

      {/* Affected record */}
      <div className="space-y-2">
        {title('w-32')}
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          <RowSkeleton w="w-24" />
          <RowSkeleton w="w-52" />
        </div>
      </div>

      {/* Request */}
      <div className="space-y-2">
        {title('w-20')}
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          <RowSkeleton w="w-48" />
          <RowSkeleton w="w-28" />
          <RowSkeleton w="w-44" />
          <RowSkeleton w="w-56" />
        </div>
      </div>

      {/* What changed */}
      <div className="space-y-2">
        {title('w-28')}
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  )
}

/* ---------- drawer ---------- */

/**
 * Shows only the GET /audit-logs/:id response. The selected list row is used
 * for nothing but its id (to open the drawer and fetch the record).
 */
export default function AuditLogDetailDrawer({ log, onClose }) {
  const id = log?.id
  const { data, isLoading, isError, refetch } = useAuditLog(id, { enabled: Boolean(id) })
  const raw = extractItem(data, 'log', 'auditLog')
  const entry = raw && (raw._id || raw.id) ? normalizeLog(raw) : null

  return (
    <CommonDrawer
      open={Boolean(id)}
      onClose={onClose}
      title="Audit entry"
      description={entry ? `${humanize(entry.action)} · ${formatDateTime(entry.timestamp)}` : 'Loading entry…'}
      width="sm:max-w-xl"
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {isError ? (
        <CommonEmptyState
          variant="error"
          compact
          title="Couldn't load this audit entry"
          description="Check your connection and try again."
          action={
            <CommonButton variant="secondary" onClick={() => refetch()}>
              Retry
            </CommonButton>
          }
        />
      ) : isLoading || !entry ? (
        <DetailSkeleton />
      ) : (
        <DetailBody log={entry} />
      )}
    </CommonDrawer>
  )
}
