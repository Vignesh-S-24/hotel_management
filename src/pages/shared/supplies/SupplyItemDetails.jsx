import { useMemo, useState } from 'react'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonButton from '../../../components/common/CommonButton'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonTable from '../../../components/common/CommonTable'
import { useSupplyItem, useSupplyUsageLogs } from '../../../hooks/supplies/useSuppliesHooks'
import { extractItem, extractList, extractTotal, getId, refName } from '../../../utils/apiData'
import { formatDateTime } from '../../../utils/formatDate'

/** Drawer: GET /supplies/:id + GET /supplies/usage?supplyItemId=… */
export default function SupplyItemDetails({ supplyId, onClose }) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data: itemRes, isLoading: isItemLoading } = useSupplyItem(supplyId)
  const { data: logsRes, isLoading: isLogsLoading } = useSupplyUsageLogs(
    { supplyItemId: supplyId, page, limit: pageSize },
    { enabled: Boolean(supplyId) },
  )

  const item = extractItem(itemRes, 'supply', 'item')
  const logs = useMemo(
    () =>
      extractList(logsRes, 'logs', 'usage', 'usageLogs').map((l) => ({
        ...l,
        id: getId(l),
        usedByName: refName(l.usedBy),
        roomNumber: l.room?.roomNumber || l.roomId?.roomNumber || '',
      })),
    [logsRes],
  )

  const isLow = item && Number(item.currentStock) <= Number(item.minimumLevel)

  return (
    <CommonDrawer
      open={Boolean(supplyId)}
      onClose={onClose}
      title={item?.name || 'Supply Item'}
      description={item ? `${item.category || '—'} · SKU ${item.sku || '—'}` : undefined}
      width="sm:max-w-lg"
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {isItemLoading || !item ? (
        <p className="text-sm text-text-secondary">Loading…</p>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
              <span className="text-[10px] text-text-secondary block">Current Stock</span>
              <span className="font-bold text-text-primary mt-0.5 block">
                {item.currentStock ?? 0} {item.unit}
              </span>
            </div>
            <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
              <span className="text-[10px] text-text-secondary block">Minimum Level</span>
              <span className="font-bold text-text-primary mt-0.5 block">
                {item.minimumLevel ?? 0} {item.unit}
              </span>
            </div>
            <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
              <span className="text-[10px] text-text-secondary block">Stock Status</span>
              <span className="mt-1 block">
                {isLow ? <CommonBadge tone="error">Low Stock</CommonBadge> : <CommonBadge tone="success">Sufficient</CommonBadge>}
              </span>
            </div>
            <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
              <span className="text-[10px] text-text-secondary block">Active</span>
              <span className="font-bold text-text-primary mt-0.5 block">{item.isActive === false ? 'No' : 'Yes'}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2">Usage History</h4>
            <CommonTable
              loading={isLogsLoading}
              rows={logs}
              rowKey="id"
              pagination={{
                page,
                pageSize,
                total: extractTotal(logsRes, logs.length),
                onPageChange: setPage,
                onPageSizeChange: (size) => {
                  setPageSize(size)
                  setPage(1)
                },
              }}
              columns={[
                {
                  key: 'usageDate',
                  header: 'Date',
                  primary: true,
                  render: (l) => formatDateTime(l.usageDate || l.createdAt),
                },
                {
                  key: 'quantityUsed',
                  header: 'Qty',
                  render: (l) => (
                    <span className="font-semibold text-error">
                      -{l.quantityUsed} {item.unit}
                    </span>
                  ),
                },
                { key: 'usedBy', header: 'Used By', render: (l) => l.usedByName },
                { key: 'room', header: 'Room', render: (l) => (l.roomNumber ? `Room ${l.roomNumber}` : '—') },
                { key: 'notes', header: 'Notes', render: (l) => l.notes || '—' },
              ]}
            />
          </div>
        </div>
      )}
    </CommonDrawer>
  )
}
