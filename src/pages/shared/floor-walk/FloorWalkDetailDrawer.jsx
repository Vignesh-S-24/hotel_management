import { useMemo } from 'react'
import {
  CalendarClock,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  History,
  MessageSquareText,
  Paperclip,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { useFloorWalk } from '../../../hooks/floorWalk/useFloorWalkHooks'
import { extractItem, getId } from '../../../utils/apiData'
import { formatDate, formatTime } from '../../../utils/formatDate'
import { formatStatusLabel } from '../../../utils/formatStatus'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { Skeleton } from '../../../components/common/CommonLoader'
import {
  INSPECTION_TYPES,
  OVERALL_STATUSES,
  attachmentOf,
  checklistScore,
  floorLabel,
  issueText,
  labelOf,
  normalizeFloorWalk,
  statusToneOf,
} from './floorWalkUtils'

/* ---------- helpers ---------- */

const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

const STROKES = { success: 'stroke-success', warning: 'stroke-warning', error: 'stroke-error' }

/** "Floor 1 · 10", "Room 204", or a fallback. */
const placeTitle = (fw) => {
  if (!fw) return 'Floor walk inspection'
  const parts = [floorLabel(fw.floor), fw.roomNumber ? `Room ${fw.roomNumber}` : fw.location].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'Floor walk inspection'
}

/* ---------- sub components ---------- */

function Section({ icon: Icon, title, right, children }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
          <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />
          {title}
        </h4>
        {right}
      </div>
      {children}
    </section>
  )
}

function ScoreRing({ percent, tone }) {
  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-surface-muted" />
        {percent !== null && (
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${percent} 100`}
            className={STROKES[tone] || 'stroke-border'}
          />
        )}
      </svg>
      <span className="absolute text-sm font-semibold tabular-nums text-text-primary">
        {percent === null ? '—' : `${percent}%`}
      </span>
    </div>
  )
}

function FloorWalkDetail({ fw }) {
  const tone = statusToneOf(fw.overallStatus)
  const score = checklistScore(fw.checklist)
  const failed = score.total - score.passed
  const inspector = fw.inspectorRef
  const inspectorName = inspector?.name || fw.inspectedBy || '—'
  const wasEdited = fw.updatedAt && fw.createdAt && Date.parse(fw.updatedAt) - Date.parse(fw.createdAt) > 1000

  const facts = [
    ['Floor', floorLabel(fw.floor) || '—'],
    ['Location', fw.location || '—'],
    ['Room', fw.roomNumber ? `Room ${fw.roomNumber}` : 'Common area'],
    ['Inspection type', labelOf(INSPECTION_TYPES, fw.inspectionType)],
    ['Date', fw.inspectedAt ? formatDate(fw.inspectedAt) : '—'],
    ['Time', fw.inspectedAt ? formatTime(fw.inspectedAt) : '—'],
  ]

  return (
    <div className="space-y-5 text-xs">
      {/* Result hero */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <ScoreRing percent={score.percent} tone={tone} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <CommonBadge tone={tone} dot>
              {labelOf(OVERALL_STATUSES, fw.overallStatus)}
            </CommonBadge>
            <CommonBadge tone="primary">{labelOf(INSPECTION_TYPES, fw.inspectionType)}</CommonBadge>
          </div>
          <p className="text-sm font-semibold text-text-primary">
            {score.percent === null ? 'No checklist recorded' : `${score.passed} of ${score.total} checks passed`}
          </p>
          {score.total > 0 && (
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1 text-success">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden />
                {score.passed} passed
              </span>
              <span className={`inline-flex items-center gap-1 ${failed ? 'text-error' : 'text-text-secondary'}`}>
                <CircleX className="h-3.5 w-3.5" aria-hidden />
                {failed} failed
              </span>
              <span className={`inline-flex items-center gap-1 ${fw.issuesFound.length ? 'text-warning' : 'text-text-secondary'}`}>
                <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
                {fw.issuesFound.length} issues
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Inspector */}
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
          {initials(inspectorName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-wider text-text-secondary">Inspected by</p>
          <p className="truncate text-sm font-semibold text-text-primary">{inspectorName}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {inspector?.role && <CommonBadge tone="neutral">{formatStatusLabel(inspector.role)}</CommonBadge>}
          {inspector?.employeeId && (
            <span className="text-[11px] tabular-nums text-text-secondary">ID {inspector.employeeId}</span>
          )}
        </div>
      </div>

      {/* Facts */}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</dt>
            <dd className="mt-1 break-words text-xs font-semibold text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Checklist */}
      <Section
        icon={ClipboardCheck}
        title="Checklist"
        right={
          score.total > 0 && (
            <span className="text-[11px] tabular-nums text-text-secondary">
              {score.passed}/{score.total} passed
            </span>
          )
        }
      >
        {fw.checklist.length === 0 ? (
          <p className="rounded-xl bg-surface-muted px-3 py-4 text-center text-text-secondary">
            No checklist items recorded.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {fw.checklist.map((c, idx) => (
              <li
                key={`${c.item}-${idx}`}
                className={`flex items-start gap-2.5 px-3 py-2.5 ${c.passed ? '' : 'bg-error-soft/60'}`}
              >
                {c.passed ? (
                  <CircleCheck className="mt-px h-4 w-4 shrink-0 text-success" aria-label="Passed" />
                ) : (
                  <CircleX className="mt-px h-4 w-4 shrink-0 text-error" aria-label="Failed" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-text-primary">{c.item || c.label}</p>
                  {c.notes && <p className="mt-0.5 text-[11px] text-text-secondary">{c.notes}</p>}
                </div>
                <CommonBadge tone={c.passed ? 'success' : 'error'}>{c.passed ? 'Pass' : 'Fail'}</CommonBadge>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Observations */}
      <Section icon={MessageSquareText} title="Observations">
        {fw.observations ? (
          <p className="whitespace-pre-line break-words rounded-xl border-l-2 border-primary bg-surface-muted px-3 py-2.5 text-xs leading-5 text-text-primary">
            {fw.observations}
          </p>
        ) : (
          <p className="rounded-xl bg-surface-muted px-3 py-2.5 text-text-secondary">No observations recorded.</p>
        )}
      </Section>

      {/* Issues */}
      <Section
        icon={TriangleAlert}
        title="Issues found"
        right={<span className="text-[11px] tabular-nums text-text-secondary">{fw.issuesFound.length}</span>}
      >
        {fw.issuesFound.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-success/20 bg-success-soft px-3 py-2.5 text-success">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
            <span className="font-medium">No issues reported during this walk.</span>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {fw.issuesFound.map((issue, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-lg border border-error/20 bg-error-soft px-3 py-2 text-text-primary"
              >
                <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0 text-error" aria-hidden />
                <span className="min-w-0 flex-1 break-words">{issueText(issue)}</span>
                {issue?.severity && (
                  <CommonBadge tone={issue.severity === 'high' || issue.severity === 'critical' ? 'error' : 'warning'}>
                    {formatStatusLabel(issue.severity)}
                  </CommonBadge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Attachments */}
      {fw.attachments.length > 0 && (
        <Section
          icon={Paperclip}
          title="Attachments"
          right={<span className="text-[11px] tabular-nums text-text-secondary">{fw.attachments.length}</span>}
        >
          <div className="grid grid-cols-3 gap-2">
            {fw.attachments.map(attachmentOf).map((a, idx) =>
              a.isImage ? (
                <a
                  key={idx}
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden rounded-xl border border-border transition hover:opacity-90"
                >
                  <img src={a.url} alt={a.filename} className="aspect-square w-full object-cover" />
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
                  <span className="line-clamp-2 break-all">{a.filename}</span>
                </a>
              ),
            )}
          </div>
        </Section>
      )}

      {/* Record info */}
      <Section icon={History} title="Record">
        <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-text-secondary">Inspected at</dt>
            <dd className="font-medium tabular-nums text-text-primary">{fmtDateTime(fw.inspectedAt)}</dd>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-text-secondary">Recorded at</dt>
            <dd className="font-medium tabular-nums text-text-primary">{fmtDateTime(fw.createdAt)}</dd>
          </div>
          {wasEdited && (
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-text-secondary">Last updated</dt>
              <dd className="font-medium tabular-nums text-text-primary">{fmtDateTime(fw.updatedAt)}</dd>
            </div>
          )}
        </dl>
      </Section>
    </div>
  )
}

/* ---------- skeleton ---------- */

function SectionSkeleton({ titleWidth = 'w-24', children }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between">
        <Skeleton className={`h-4 ${titleWidth}`} />
        <Skeleton className="h-3 w-12" />
      </div>
      {children}
    </div>
  )
}

/** Mirrors the loaded layout section by section. */
function FloorWalkDetailSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading inspection">
      {/* Hero */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-40" />
          <div className="flex gap-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-14" />
          </div>
        </div>
      </div>

      {/* Inspector */}
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
        <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>

      {/* Facts */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
            <Skeleton className="h-2.5 w-14" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
      </div>

      {/* Checklist */}
      <SectionSkeleton>
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-2.5 px-3 py-2.5">
              <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
              <Skeleton className={`h-3.5 ${['w-48', 'w-32', 'w-36', 'w-52', 'w-40', 'w-44'][i]}`} />
              <Skeleton className="ml-auto h-5 w-10 rounded-full" />
            </div>
          ))}
        </div>
      </SectionSkeleton>

      {/* Observations */}
      <SectionSkeleton titleWidth="w-28">
        <Skeleton className="h-12 w-full rounded-xl" />
      </SectionSkeleton>

      {/* Issues */}
      <SectionSkeleton titleWidth="w-28">
        <Skeleton className="h-10 w-full rounded-xl" />
      </SectionSkeleton>

      {/* Record */}
      <SectionSkeleton titleWidth="w-16">
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1].map((i) => (
            <div key={i} className="flex justify-between px-3 py-2.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      </SectionSkeleton>
    </div>
  )
}

/* ---------- drawer ---------- */

export default function FloorWalkDetailDrawer({ detailId, onClose }) {
  const detailQuery = useFloorWalk(detailId)
  const detail = useMemo(() => {
    const raw = extractItem(detailQuery.data, 'inspection', 'floorWalk')
    return raw && getId(raw) ? normalizeFloorWalk(raw) : null
  }, [detailQuery.data])

  return (
    <CommonDrawer
      open={Boolean(detailId)}
      onClose={onClose}
      title={placeTitle(detail)}
      description={
        detail?.inspectedAt ? (
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden />
            Floor walk · {formatDate(detail.inspectedAt)}, {formatTime(detail.inspectedAt)}
          </span>
        ) : (
          'Floor walk inspection'
        )
      }
      width="sm:max-w-xl"
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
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
  )
}
