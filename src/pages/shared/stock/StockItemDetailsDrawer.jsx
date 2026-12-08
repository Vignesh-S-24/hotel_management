import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useStockItem, useStockTransactions } from '../../../hooks/stock/useStockHooks'
import { extractItem, extractList, getId } from '../../../utils/apiData'
import { formatDateTime } from '../../../utils/formatDate'
import { STOCK_TX_LABELS, normalizeStockItem, normalizeStockTx } from './stockUtils'

/** GET /stock/:id plus the item's recent ledger (GET /stock/transactions?stockItemId=). */
export default function StockItemDetailsDrawer({ item, onClose, onEdit }) {
  const itemId = getId(item)
  const { data: itemRes, isLoading } = useStockItem(itemId)
  const { data: txRes, isLoading: isTxLoading } = useStockTransactions(
    { stockItemId: itemId, page: 1, limit: 10 },
    { enabled: Boolean(itemId) },
  )

  if (!item) return null
  const detail = normalizeStockItem(extractItem(itemRes, 'item', 'stockItem') || item)
  const transactions = extractList(txRes, 'transactions').map(normalizeStockTx)

  const stat = (label, value) => (
    <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
      <span className="text-[10px] text-text-secondary block">{label}</span>
      <span className="font-bold text-text-primary mt-0.5 block">{value}</span>
    </div>
  )

  return (
    <CommonDrawer
      open={Boolean(item)}
      onClose={onClose}
      title={detail.name}
      description={`${detail.category ?? '—'}${detail.sku ? ` · SKU ${detail.sku}` : ''}`}
      width="sm:max-w-lg"
      footer={
        <>
          {onEdit && (
            <CommonButton variant="outline" onClick={() => onEdit(detail)}>
              Edit Item
            </CommonButton>
          )}
          <CommonButton variant="secondary" onClick={onClose}>
            Close
          </CommonButton>
        </>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {stat('Available', `${detail.availableQuantity} ${detail.unit ?? ''}`)}
            {stat('Min Level', `${detail.minimumStockLevel} ${detail.unit ?? ''}`)}
            {stat('Status', detail.isActive ? 'Active' : 'Inactive')}
            {stat('Alert', detail.isLow ? 'Low stock' : 'OK')}
          </div>

          <div>
            <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2">Recent Movements</h4>
            {isTxLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : transactions.length === 0 ? (
              <p className="text-text-secondary">No stock movements recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {transactions.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 p-2.5">
                    <div>
                      <CommonBadge tone={String(t.type).includes('out') || t.type === 'issue' ? 'error' : 'success'}>
                        {STOCK_TX_LABELS[t.type] || t.type}
                      </CommonBadge>
                      {t.reason && <p className="mt-1 text-text-secondary">{t.reason}</p>}
                      <p className="text-[10px] text-text-secondary mt-0.5">
                        {t.performedBy} · {t.date ? formatDateTime(t.date) : '—'}
                      </p>
                    </div>
                    <span className="font-black text-text-primary whitespace-nowrap">
                      {t.quantity} {detail.unit ?? ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </CommonDrawer>
  )
}
