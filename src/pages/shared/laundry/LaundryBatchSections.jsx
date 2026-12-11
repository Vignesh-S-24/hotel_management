import { useMemo } from 'react'
import {
  ArrowRight,
  Check,
  CircleDot,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  Sparkles,
  Store,
  Truck,
  UserRound,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import { Skeleton } from '../../../components/common/CommonLoader'
import { getId } from '../../../utils/apiData'
import { formatStatusLabel } from '../../../utils/formatStatus'
import { statusLabel, statusTone } from './laundryUtils'

/* ---------- helpers ---------- */

export const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

const ts = (v) => (v ? Date.parse(v) : 0)

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

/** Lifecycle shown in the stepper. Each API status maps onto one step. */
const STEPS = [
  { key: 'collected', label: 'Collected', icon: PackagePlus },
  { key: 'sent', label: 'Sent', icon: Truck },
  { key: 'returned', label: 'Returned', icon: PackageCheck },
  { key: 'fresh', label: 'Fresh', icon: Sparkles },
]
const STEP_OF_STATUS = {
  dirty: 0,
  collected: 0,
  sent: 1,
  sent_for_laundry: 1,
  in_wash: 1,
  partially_returned: 2,
  returned: 2,
  fresh: 3,
  completed: 3,
}

/** Title + icon for each history transition. */
const EVENT_META = {
  dirty: { title: 'Batch collected', icon: PackagePlus, cls: 'bg-warning-soft text-warning' },
  collected: { title: 'Batch collected', icon: PackagePlus, cls: 'bg-warning-soft text-warning' },
  sent: { title: 'Sent for laundry', icon: Truck, cls: 'bg-info-soft text-info' },
  sent_for_laundry: { title: 'Sent for laundry', icon: Truck, cls: 'bg-info-soft text-info' },
  in_wash: { title: 'In wash', icon: Truck, cls: 'bg-info-soft text-info' },
  partially_returned: { title: 'Partially returned', icon: RotateCcw, cls: 'bg-violet-soft text-violet' },
  returned: { title: 'Returned from laundry', icon: PackageCheck, cls: 'bg-violet-soft text-violet' },
  fresh: { title: 'Marked fresh', icon: Sparkles, cls: 'bg-success-soft text-success' },
  completed: { title: 'Completed', icon: Check, cls: 'bg-success-soft text-success' },
}
const eventMeta = (s) =>
  EVENT_META[s] || { title: statusLabel(s), icon: CircleDot, cls: 'bg-surface-muted text-text-secondary' }

// Notes the API writes on its own; the event title already says it.
const GENERIC_NOTES = new Set(['laundry record created'])
const meaningfulNote = (n) => (n && !GENERIC_NOTES.has(n.trim().toLowerCase()) ? n.trim() : null)

/** Resolves id-only refs (createdBy, history[].changedBy) against populated refs and a users list. */
export function usePeopleResolver(batch, users = []) {
  const people = useMemo(() => {
    const map = Object.fromEntries(users.map((u) => [getId(u), u]))
    ;[batch?.assignedTo, batch?.createdBy].forEach((p) => {
      if (p && typeof p === 'object' && getId(p)) map[getId(p)] = p
    })
    return map
  }, [batch, users])
  return (ref) => (!ref ? null : typeof ref === 'object' ? ref : people[ref] || null)
}

/** Splits quantities into returned / damaged / still at laundry / not sent. */
export const quantityBreakdown = (batch) => {
  const total = batch.totalQuantity
  const sent = batch.sentQuantity
  const returned = batch.returnedQuantity
  const damaged = batch.damagedQuantity
  const outstanding = Number(batch.outstandingQuantity ?? Math.max(0, sent - returned - damaged))
  const notSent = Math.max(0, total - sent)
  return { total, sent, returned, damaged, outstanding, notSent }
}

/* ---------- layout ---------- */

export function Card({ icon: Icon, title, right, children, className = '' }) {
  return (
    <section className={`card p-4 shadow-card ${className}`}>
      {title && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
            {Icon && <Icon className="h-3.5 w-3.5 text-primary" aria-hidden />}
            {title}
          </h2>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

/* ---------- sections ---------- */

export function BatchStepper({ status }) {
  const current = STEP_OF_STATUS[status] ?? 0
  const partial = status === 'partially_returned'
  return (
    <ol className="flex items-center">
      {STEPS.map((step, i) => {
        const done = i < current || (i === current && i === STEPS.length - 1)
        const active = i === current && !done
        const Icon = done ? Check : step.icon
        return (
          <li key={step.key} className={`flex items-center ${i < STEPS.length - 1 ? 'flex-1' : ''}`}>
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-inset ${
                  done
                    ? 'bg-success text-white ring-success'
                    : active
                      ? 'bg-primary-soft text-primary ring-primary/40'
                      : 'bg-surface-muted text-text-secondary ring-border'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span
                className={`whitespace-nowrap text-[11px] font-medium ${
                  done || active ? 'text-text-primary' : 'text-text-secondary'
                }`}
              >
                {active && partial ? 'Partly returned' : step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span className={`mx-2 mb-5 h-0.5 flex-1 rounded-full ${i < current ? 'bg-success' : 'bg-border'}`} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

function QtyTile({ label, value, tone }) {
  const color =
    value > 0 && tone === 'error'
      ? 'text-error'
      : value > 0 && tone === 'warning'
        ? 'text-warning'
        : value > 0 && tone === 'success'
          ? 'text-success'
          : 'text-text-primary'
  return (
    <div className="rounded-xl border border-border bg-surface-muted px-3 py-3">
      <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
      <p className={`mt-1.5 text-xl font-semibold tabular-nums leading-none ${color}`}>{value}</p>
    </div>
  )
}

export function BatchQuantities({ batch }) {
  const q = quantityBreakdown(batch)
  const segments = [
    { key: 'returned', value: q.returned, cls: 'bg-success', label: 'Returned' },
    { key: 'damaged', value: q.damaged, cls: 'bg-error', label: 'Damaged' },
    { key: 'outstanding', value: q.outstanding, cls: 'bg-info', label: 'At laundry' },
    { key: 'notSent', value: q.notSent, cls: 'bg-warning', label: 'Not sent' },
  ].filter((s) => s.value > 0)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <QtyTile label="Total" value={q.total} />
        <QtyTile label="Sent" value={q.sent} />
        <QtyTile label="Returned" value={q.returned} tone="success" />
        <QtyTile label="Damaged" value={q.damaged} tone="error" />
        <QtyTile label="Outstanding" value={q.outstanding} tone="warning" />
      </div>
      {q.total > 0 && (
        <div className="space-y-1.5">
          <div className="flex h-2 overflow-hidden rounded-full bg-surface-muted">
            {segments.map((s) => (
              <div key={s.key} className={s.cls} style={{ width: `${(s.value / q.total) * 100}%` }} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {segments.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1 text-[11px] text-text-secondary">
                <span className={`h-2 w-2 rounded-full ${s.cls}`} aria-hidden />
                {s.label} <span className="font-medium tabular-nums text-text-primary">{s.value}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function PersonRow({ label, person }) {
  return (
    <div className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
          person ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-text-secondary'
        }`}
      >
        {person ? initials(person.name) : <UserRound className="h-4 w-4" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
        <p className={`truncate text-sm font-semibold ${person?.name ? 'text-text-primary' : 'text-text-secondary'}`}>
          {person?.name || 'Not assigned'}
        </p>
        {person && (person.employeeId || person.role) && (
          <p className="truncate text-[11px] text-text-secondary">
            {[person.employeeId && `ID ${person.employeeId}`, person.role && formatStatusLabel(person.role)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>
    </div>
  )
}

export function BatchPeople({ batch, resolve }) {
  return (
    <div className="divide-y divide-border">
      <PersonRow label="Assigned to" person={resolve(batch.assignedTo)} />
      <PersonRow label="Created by" person={resolve(batch.createdBy)} />
      <div className="flex items-center gap-2.5 pt-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-text-secondary">
          <Store className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-secondary">Laundry vendor</p>
          <p className={`truncate text-sm font-semibold ${batch.vendorName ? 'text-text-primary' : 'text-text-secondary'}`}>
            {batch.vendorName || 'Not sent yet'}
          </p>
        </div>
      </div>
    </div>
  )
}

export function BatchDates({ batch }) {
  const dates = [
    { label: 'Collected', value: batch.createdAt },
    { label: 'Sent', value: batch.sentAt },
    { label: 'Returned', value: batch.returnedAt },
    { label: 'Last updated', value: batch.updatedAt },
  ]
  return (
    <dl className="divide-y divide-border text-xs">
      {dates.map((d) => (
        <div key={d.label} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
          <dt className="text-text-secondary">{d.label}</dt>
          <dd className={`text-right tabular-nums ${d.value ? 'font-medium text-text-primary' : 'text-text-secondary'}`}>
            {fmtDateTime(d.value) || '—'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function BatchNotes({ notes }) {
  return notes ? (
    <p className="whitespace-pre-line break-words rounded-lg border-l-2 border-primary bg-surface-muted px-3 py-2.5 text-xs leading-5 text-text-primary">
      {notes}
    </p>
  ) : (
    <p className="text-xs text-text-secondary">No notes added.</p>
  )
}

export function BatchTimeline({ history: raw = [], resolve }) {
  const history = useMemo(
    () => (Array.isArray(raw) ? [...raw].sort((a, b) => ts(b.changedAt) - ts(a.changedAt)) : []),
    [raw],
  )

  if (history.length === 0) {
    return <p className="rounded-lg bg-surface-muted px-3 py-6 text-center text-xs text-text-secondary">No activity recorded yet.</p>
  }

  return (
    <ol className="relative space-y-3 pl-10 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-border">
      {history.map((h, i) => {
        const meta = eventMeta(h.toStatus)
        const Icon = meta.icon
        const actor = resolve(h.changedBy)
        const note = meaningfulNote(h.note)
        const qty = [
          ['Sent', h.sentQuantity],
          ['Returned', h.returnedQuantity],
          ['Damaged', h.damagedQuantity],
          ['Outstanding', h.outstandingQuantity],
        ].filter(([, v]) => Number(v) > 0)
        return (
          <li key={`${h.changedAt}-${i}`} className="relative">
            <span
              className={`absolute -left-10 top-2 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-surface ${meta.cls}`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="rounded-xl border border-border bg-surface px-3.5 py-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary">{meta.title}</p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {actor?.name ? (
                      <>
                        by <span className="font-medium text-text-primary">{actor.name}</span>
                        {actor.employeeId ? ` · ${actor.employeeId}` : ''}
                      </>
                    ) : (
                      'System'
                    )}
                  </p>
                </div>
                <p className="shrink-0 text-xs tabular-nums text-text-secondary">{fmtDateTime(h.changedAt) || '—'}</p>
              </div>

              {h.fromStatus && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <CommonBadge tone={statusTone(h.fromStatus)}>{statusLabel(h.fromStatus)}</CommonBadge>
                  <ArrowRight className="h-3 w-3 text-text-secondary" aria-hidden />
                  <CommonBadge tone={statusTone(h.toStatus)}>{statusLabel(h.toStatus)}</CommonBadge>
                </div>
              )}

              {qty.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {qty.map(([label, v]) => (
                    <span key={label} className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] text-text-secondary">
                      {label} <span className="font-semibold tabular-nums text-text-primary">{v}</span>
                    </span>
                  ))}
                </div>
              )}

              {note && (
                <p className="mt-2.5 rounded-lg border-l-2 border-border bg-surface-muted px-2.5 py-1.5 text-xs text-text-primary">
                  {note}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/* ---------- skeleton ---------- */

const CardSkeleton = ({ titleWidth = 'w-28', children }) => (
  <div className="card space-y-3 p-4 shadow-card">
    <Skeleton className={`h-4 ${titleWidth}`} />
    {children}
  </div>
)

/** Mirrors LaundryDetailPage: header, then main column + sidebar. */
export function LaundryDetailSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading laundry batch">
      <Skeleton className="h-4 w-32" />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-52" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-20 rounded-lg" />
          <Skeleton className="h-9 w-20 rounded-lg" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Progress */}
          <CardSkeleton titleWidth="w-24">
            <div className="flex items-center pt-1">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`flex items-center ${i < 3 ? 'flex-1' : ''}`}>
                  <div className="flex flex-col items-center gap-1.5">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <Skeleton className="h-3 w-14" />
                  </div>
                  {i < 3 && <Skeleton className="mx-2 mb-5 h-0.5 flex-1" />}
                </div>
              ))}
            </div>
          </CardSkeleton>

          {/* Quantities */}
          <CardSkeleton titleWidth="w-24">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="space-y-2 rounded-xl border border-border bg-surface-muted px-3 py-3">
                  <Skeleton className="h-2.5 w-12" />
                  <Skeleton className="h-5 w-8" />
                </div>
              ))}
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
          </CardSkeleton>

          {/* Timeline */}
          <CardSkeleton titleWidth="w-32">
            <ol className="relative space-y-3 pl-10 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-border">
              {[0, 1, 2].map((i) => (
                <li key={i} className="relative">
                  <Skeleton className="absolute -left-10 top-2 h-8 w-8 rounded-full" />
                  <div className="space-y-2.5 rounded-xl border border-border bg-surface px-3.5 py-3">
                    <div className="flex justify-between gap-3">
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-3 w-32" />
                    </div>
                    {i < 2 && (
                      <div className="flex items-center gap-1.5">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-3 w-3" />
                        <Skeleton className="h-5 w-20 rounded-full" />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </CardSkeleton>
        </div>

        <div className="space-y-5">
          {/* People */}
          <CardSkeleton titleWidth="w-32">
            <div className="divide-y divide-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-2.5 w-16" />
                    <Skeleton className="h-4 w-24" />
                    {i < 2 && <Skeleton className="h-2.5 w-20" />}
                  </div>
                </div>
              ))}
            </div>
          </CardSkeleton>

          {/* Dates */}
          <CardSkeleton titleWidth="w-24">
            <div className="divide-y divide-border">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex justify-between py-2 first:pt-0 last:pb-0">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-28" />
                </div>
              ))}
            </div>
          </CardSkeleton>

          {/* Notes */}
          <CardSkeleton titleWidth="w-16">
            <Skeleton className="h-12 w-full rounded-lg" />
          </CardSkeleton>
        </div>
      </div>
    </div>
  )
}

