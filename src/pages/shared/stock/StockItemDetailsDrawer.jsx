import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  Check,
  Copy,
  History,
  Package,
  Pencil,
  TriangleAlert,
} from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useStockItem, useStockTransactions } from '../../../hooks/stock/useStockHooks'
import { extractItem, extractList, getId } from '../../../utils/apiData'
import { STOCK_TX_LABELS, normalizeStockItem, normalizeStockTx } from './stockUtils'

const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—'

const isOutgoing = (type) => /out|issue/i.test(String(type))

/* ---------- pieces ---------- */

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false)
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
      className="inline-flex items-center gap-1 rounded px-1 font-mono text-xs text-text-secondary hover:bg-surface-muted hover:text-text-primary"
      title="Copy SKU"
    >
      {value}
      {copied ? <Check className="h-3 w-3 text-success" aria-hidden /> : <Copy className="h-3 w-3" aria-hidden />}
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

function StockLevel({ item }) {
  const unit = item.unit || ''
  const available = item.availableQuantity
  const min = item.minimumStockLevel
  // Scale so the minimum sits at 40% of the bar when stock is healthy.
  const max = Math.max(available, min * 2.5, 1)
  const pct = Math.min(100, (available / max) * 100)
  const minPct = Math.min(100, (min / max) * 100)
  const diff = available - min
  const tone = available === 0 ? 'error' : item.isLow ? 'warning' : 'success'
  const bar = { error: 'bg-error', warning: 'bg-warning', success: 'bg-success' }[tone]

  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-text-secondary">Available now</p>
          <p className="mt-1 text-3xl font-bold leading-none tabular-nums text-text-primary">
            {available}
            <span className="ml-1 text-sm font-medium text-text-secondary">{unit}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-text-secondary">Minimum level</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-text-primary">
            {min} {unit}
          </p>
        </div>
      </div>

      <div className="relative mt-4">
        <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
          <div className={`h-full rounded-full ${bar} transition-all`} style={{ width: `${pct}%` }} />
        </div>
        {min > 0 && (
          <span
            className="absolute -top-1 w-0.5 rounded-full bg-text-primary/60"
            style={{ left: `${minPct}%`, height: '18px' }}
            title={`Minimum ${min} ${unit}`}
            aria-hidden
          />
        )}
      </div>

      <p
        className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${
          tone === 'success' ? 'text-success' : tone === 'warning' ? 'text-warning' : 'text-error'
        }`}
      >
        {tone !== 'success' && <TriangleAlert className="h-3.5 w-3.5" aria-hidden />}
        {available === 0
          ? 'Out of stock — reorder now'
          : item.isLow
            ? `Low stock — ${Math.abs(diff)} ${unit} ${diff < 0 ? 'below' : 'above'} minimum`
            : `Healthy — ${diff} ${unit} above minimum`}
      </p>
    </div>
  )
}

function ItemBody({ item, transactions, txLoading }) {
  return (
    <div className="space-y-5 text-xs">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Package className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.category && <CommonBadge tone="primary">{item.category}</CommonBadge>}
            <CommonBadge tone={item.isActive ? 'success' : 'neutral'} dot>
              {item.isActive ? 'Active' : 'Inactive'}
            </CommonBadge>
            {item.availableQuantity === 0 ? (
              <CommonBadge tone="error">Out of stock</CommonBadge>
            ) : (
              item.isLow && <CommonBadge tone="warning">Low stock</CommonBadge>
            )}
          </div>
          {item.sku && (
            <div className="mt-1 -ml-1">
              <CopyButton value={item.sku} />
            </div>
          )}
        </div>
      </div>

      <StockLevel item={item} />

      {/* Details */}
      <Section icon={CalendarClock} title="Details">
        <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[
            ['Unit', item.unit || '—'],
            ['Category', item.category || '—'],
            ['Added', fmtDateTime(item.createdAt)],
            ['Last updated', fmtDateTime(item.updatedAt)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <dt className="text-text-secondary">{label}</dt>
              <dd className="text-right font-medium tabular-nums text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* Movements */}
      <Section
        icon={History}
        title="Recent movements"
        right={!txLoading && <span className="text-[11px] text-text-secondary">Last {transactions.length}</span>}
      >
        {txLoading ? (
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-3">
                <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-4 w-12" />
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface-muted px-4 py-6 text-center">
            <Boxes className="h-5 w-5 text-text-secondary" aria-hidden />
            <p className="mt-1.5 font-medium text-text-primary">No movements yet</p>
            <p className="mt-0.5 text-text-secondary">Receipts, issues and adjustments will appear here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {transactions.map((t) => {
              const out = isOutgoing(t.type)
              const Icon = out ? ArrowUpRight : ArrowDownLeft
              return (
                <li key={t.id} className="flex items-start gap-3 px-3 py-2.5">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      out ? 'bg-error-soft text-error' : 'bg-success-soft text-success'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-text-primary">{STOCK_TX_LABELS[t.type] || t.type}</p>
                    {t.reason && <p className="mt-0.5 break-words text-text-secondary">{t.reason}</p>}
                    <p className="mt-0.5 text-[11px] text-text-secondary">
                      {t.performedBy} · {fmtDateTime(t.date)}
                    </p>
                  </div>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${out ? 'text-error' : 'text-success'}`}>
                    {out ? '−' : '+'}
                    {t.quantity} <span className="text-xs font-medium text-text-secondary">{item.unit}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
    </div>
  )
}

function ItemSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading stock item">
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex justify-between">
          <div className="space-y-2">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-8 w-24" />
          </div>
          <div className="flex flex-col items-end space-y-2">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-4 w-14" />
          </div>
        </div>
        <Skeleton className="h-2.5 w-full rounded-full" />
        <Skeleton className="h-3 w-48" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex justify-between px-3 py-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-40" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------- drawer ---------- */

/**
 * GET /stock/:id plus the item's recent ledger (GET /stock/transactions?stockItemId=).
 * The `item` prop is only used for its id; everything displayed comes from the API.
 */
export default function StockItemDetailsDrawer({ item, onClose, onEdit }) {
  const itemId = getId(item)
  const query = useStockItem(itemId)
  const { data: txRes, isLoading: isTxLoading } = useStockTransactions(
    { stockItemId: itemId, page: 1, limit: 10 },
    { enabled: Boolean(itemId) },
  )

  const detail = useMemo(() => {
    const raw = extractItem(query.data, 'item', 'stockItem')
    return raw && getId(raw) ? normalizeStockItem(raw) : null
  }, [query.data])
  const transactions = useMemo(() => extractList(txRes, 'transactions').map(normalizeStockTx), [txRes])

  if (!itemId) return null

  return (
    <CommonDrawer
      open
      onClose={onClose}
      title={detail ? detail.name : 'Stock item'}
      description={detail ? `${detail.category || 'Uncategorised'}${detail.unit ? ` · counted in ${detail.unit}` : ''}` : 'Loading item…'}
      width="sm:max-w-xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {onEdit && detail ? (
            <CommonButton variant="outline" icon={Pencil} onClick={() => onEdit(detail)}>
              Edit item
            </CommonButton>
          ) : (
            <span />
          )}
          <CommonButton variant="secondary" onClick={onClose}>
            Close
          </CommonButton>
        </div>
      }
    >
      {query.isError ? (
        <CommonEmptyState
          variant="error"
          compact
          title="Couldn't load this stock item"
          description="Check your connection and try again."
          action={
            <CommonButton variant="secondary" onClick={() => query.refetch()}>
              Retry
            </CommonButton>
          }
        />
      ) : query.isLoading || !detail ? (
        <ItemSkeleton />
      ) : (
        <ItemBody item={detail} transactions={transactions} txLoading={isTxLoading} />
      )}
    </CommonDrawer>
  )
}
