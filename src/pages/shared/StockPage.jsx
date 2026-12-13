import { useMemo, useState } from 'react'
import { Eye, PackagePlus, Pencil, Plus, SlidersHorizontal } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { can, canAny, MODULES, ACTIONS } from '../../utils/permissions'
import {
  useAdjustStockBalance,
  useCreateStockItem,
  useRecordStockReceipt,
  useStockAlerts,
  useStockItems,
  useStockRequests,
  useStockTransactions,
  useUpdateStockItem,
} from '../../hooks/stock/useStockHooks'
import { useDebounce } from '../../hooks/useDebounce'
import { useUsers } from '../../hooks/users/useUsersHooks'
import { STOCK_CATEGORIES, ROLES } from '../../utils/constants'
import { extractList, extractTotal, getId } from '../../utils/apiData'
import { formatDateTime } from '../../utils/formatDate'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CommonSearch from '../../components/common/CommonSearch'
import CommonSelect from '../../components/common/CommonSelect'
import Tabs from '../../components/shared/Tabs'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import AddStockItemModal from './stock/AddStockItemModal'
import StockTransactionModal from './stock/StockTransactionModal'
import StockItemDetailsDrawer from './stock/StockItemDetailsDrawer'
import StockRequestDetailsDrawer from './stock/StockRequestDetailsDrawer'
import {
  STOCK_REQUEST_STATUS_TONE,
  STOCK_TX_LABELS,
  normalizeStockItem,
  normalizeStockRequest,
  normalizeStockTx,
  summarizeLines,
} from './stock/stockUtils'

const usePager = (initialSize = 10) => {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialSize)
  const reset = () => setPage(1)
  const props = (total) => ({
    page,
    pageSize,
    total,
    onPageChange: setPage,
    onPageSizeChange: (size) => {
      setPageSize(size)
      setPage(1)
    },
  })
  return { page, pageSize, reset, props }
}

export default function StockPage() {
  const { user } = useAuth()
  const canCreate = can(user, MODULES.STOCK, ACTIONS.CREATE)
  const canUpdate = can(user, MODULES.STOCK, ACTIONS.UPDATE)
  const canAdjust = can(user, MODULES.STOCK, ACTIONS.ADJUST)
  const canManageRequests = canAny(user, [
    `${MODULES.STOCK_REQUESTS}.${ACTIONS.APPROVE}`,
    `${MODULES.STOCK_REQUESTS}.${ACTIONS.REJECT}`,
    `${MODULES.STOCK_REQUESTS}.${ACTIONS.ISSUE}`,
  ])
  const canManage = canCreate || canUpdate || canAdjust || canManageRequests

  const [activeTab, setActiveTab] = useState('items')
  const [activeCategory, setActiveCategory] = useState('All')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 400)
  const [txTypeFilter, setTxTypeFilter] = useState('')
  const [txItemFilter, setTxItemFilter] = useState('')
  const [txRange, setTxRange] = useState(() => ({ preset: 'thisMonth', ...getPresetRange('thisMonth') }))
  const [requestStatus, setRequestStatus] = useState('pending')
  const [requestedByFilter, setRequestedByFilter] = useState('')

  const itemsPager = usePager()
  const txPager = usePager()
  const reqPager = usePager()

  // --- Queries ---
  const { data: itemsRes, isLoading: isItemsLoading } = useStockItems({
    page: itemsPager.page,
    limit: itemsPager.pageSize,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(activeCategory !== 'All' ? { category: activeCategory } : {}),
    ...(lowStockOnly ? { lowStock: true } : {}),
  })
  const { data: alertsRes, isLoading: isAlertsLoading } = useStockAlerts()
  // GET /stock/transactions?page&limit&stockItemId&transactionType&fromDate&toDate
  const { data: txRes, isLoading: isTxLoading } = useStockTransactions(
    {
      page: txPager.page,
      limit: txPager.pageSize,
      stockItemId: txItemFilter,
      transactionType: txTypeFilter,
      fromDate: txRange.start,
      toDate: txRange.end,
    },
    { enabled: activeTab === 'transactions' },
  )
  // Item picker for the transactions filter (whole catalogue, not the paged items tab)
  const { data: txCatalogueRes } = useStockItems({ page: 1, limit: 100 }, { enabled: activeTab === 'transactions' })
  const txItemOptions = useMemo(
    () =>
      extractList(txCatalogueRes, 'items', 'stockItems', 'stock')
        .map((i) => ({ value: getId(i), label: i.name || i.itemName || '—' }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [txCatalogueRes],
  )

  // GET /stock/requests?page&limit&status&requestedBy
  const { data: reqRes, isLoading: isReqLoading } = useStockRequests(
    {
      page: reqPager.page,
      limit: reqPager.pageSize,
      status: requestStatus,
      requestedBy: requestedByFilter,
    },
    { enabled: canManage },
  )
  const { data: requestersRes } = useUsers({ limit: 100 }, { enabled: canManage && activeTab === 'requests' })
  const requesterOptions = useMemo(
    () =>
      extractList(requestersRes, 'users').map((u) => ({
        value: getId(u),
        label: `${u.name}${u.employeeId ? ` · ${u.employeeId}` : ''}`,
      })),
    [requestersRes],
  )

  // --- Mutations ---
  const createItemMutation = useCreateStockItem()
  const updateItemMutation = useUpdateStockItem()
  const receiptMutation = useRecordStockReceipt()
  const adjustMutation = useAdjustStockBalance()

  const stockItems = useMemo(() => extractList(itemsRes, 'items', 'stockItems', 'stock').map(normalizeStockItem), [itemsRes])
  const alerts = useMemo(() => extractList(alertsRes, 'alerts', 'items', 'stockItems').map(normalizeStockItem), [alertsRes])
  const transactions = useMemo(() => extractList(txRes, 'transactions').map(normalizeStockTx), [txRes])
  const requests = useMemo(() => extractList(reqRes, 'requests', 'stockRequests').map(normalizeStockRequest), [reqRes])

  // Modals & drawers
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [selectedStockForTx, setSelectedStockForTx] = useState(null)
  const [txType, setTxType] = useState('receipt') // 'receipt' | 'adjust'
  const [detailItem, setDetailItem] = useState(null)
  const [detailRequest, setDetailRequest] = useState(null)

  const handleCreate = async (payload) => {
    try {
      await createItemMutation.mutateAsync(payload)
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleUpdate = async (item, payload) => {
    try {
      await updateItemMutation.mutateAsync({ id: item.id, data: payload })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleTransaction = async (item, payload) => {
    try {
      if (txType === 'adjust') {
        await adjustMutation.mutateAsync({ id: item.id, data: payload })
      } else {
        await receiptMutation.mutateAsync({ id: item.id, data: payload })
      }
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const openTx = (item, type) => {
    setTxType(type)
    setSelectedStockForTx(item)
  }

  const openEdit = (item) => {
    setDetailItem(null)
    setEditingItem(item)
  }

  const itemColumns = [
    {
      key: 'name',
      header: 'Item Name & SKU',
      primary: true,
      render: (item) => (
        <div>
          <div className="font-bold text-text-primary text-sm">{item.name}</div>
          <div className="text-[11px] text-text-secondary mt-0.5">
            {item.sku ? `SKU ${item.sku}` : '—'}
            {!item.isActive && <span className="ml-1.5 text-rose-600 font-semibold">· Inactive</span>}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (item) => (
        <span className="px-2 py-0.5 rounded font-medium text-[11px] bg-surface-muted border border-border">
          {item.category || '—'}
        </span>
      ),
    },
    {
      key: 'availableQuantity',
      header: 'Available Stock',
      render: (item) => (
        <span className="font-black text-sm text-primary">
          {item.availableQuantity} {item.unit}
        </span>
      ),
    },
    {
      key: 'minimumStockLevel',
      header: 'Alert Level',
      render: (item) =>
        item.isLow ? (
          <CommonBadge tone="error">
            {item.availableQuantity === 0 ? 'Out of Stock' : 'Low Stock'} (&le; {item.minimumStockLevel})
          </CommonBadge>
        ) : (
          <span className="text-text-secondary text-[11px]">
            Min: {item.minimumStockLevel} {item.unit}
          </span>
        ),
    },
    {
      key: 'actions',
      header: 'Stock Action',
      className: 'text-right',
      render: (item) => (
        <div className="flex justify-end">
          <CommonActionMenu
            label={`Actions for ${item.name}`}
            items={[
              { label: 'View details', icon: Eye, onClick: () => setDetailItem(item) },
              { label: 'Receive stock', icon: PackagePlus, tone: 'success', hidden: !canUpdate, divider: true, onClick: () => openTx(item, 'receipt') },
              { label: 'Adjust balance', icon: SlidersHorizontal, hidden: !canAdjust, onClick: () => openTx(item, 'adjust') },
              { label: 'Edit item', icon: Pencil, hidden: !canUpdate, divider: true, onClick: () => openEdit(item) },
            ]}
          />
        </div>
      ),
    },
  ]

  const tabs = [
    { value: 'items', label: 'Stock Items', count: extractTotal(itemsRes, stockItems.length) },
    { value: 'alerts', label: 'Low Stock Alerts', count: alerts.length },
    { value: 'transactions', label: 'Stock Ledger' },
    ...(canManage ? [{ value: 'requests', label: 'Staff Requests', count: extractTotal(reqRes, requests.length) }] : []),
  ]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            Central Stock Management
          </h1>
        </div>

        {canCreate && (
          <CommonButton variant="primary" icon={Plus} onClick={() => setShowAddModal(true)}>
            Add Stock Item
          </CommonButton>
        )}
      </div>

      <Tabs tabs={tabs} value={activeTab} onChange={setActiveTab} />

      {activeTab === 'items' && (
        <>
          {/* Search and Categories Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {['All', ...STOCK_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setActiveCategory(cat)
                    itemsPager.reset()
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                    activeCategory === cat
                      ? 'bg-primary text-white'
                      : 'bg-surface border border-border text-text-muted hover:text-text'
                  }`}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setLowStockOnly((prev) => !prev)
                  itemsPager.reset()
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  lowStockOnly
                    ? 'bg-warning text-white'
                    : 'bg-surface border border-border text-text-muted hover:text-text'
                }`}
              >
                Low Stock
              </button>
            </div>

            <div className="w-full sm:w-64">
              <CommonSearch
                value={searchTerm}
                onChange={(v) => {
                  setSearchTerm(v)
                  itemsPager.reset()
                }}
                placeholder="Search stock item..."
              />
            </div>
          </div>

          <CommonTable
            loading={isItemsLoading}
            columns={itemColumns}
            rows={stockItems}
            rowKey="id"
            pagination={itemsPager.props(extractTotal(itemsRes, stockItems.length))}
          />
        </>
      )}

      {activeTab === 'alerts' && (
        <CommonTable
          loading={isAlertsLoading}
          columns={itemColumns}
          rows={alerts}
          rowKey="id"
        />
      )}

      {activeTab === 'transactions' && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <CommonSelect
              label="Movement Type"
              value={txTypeFilter}
              onChange={(e) => {
                setTxTypeFilter(e.target.value)
                txPager.reset()
              }}
              placeholder="All movements"
              options={Object.entries(STOCK_TX_LABELS).map(([value, label]) => ({ value, label }))}
              className="sm:w-56"
            />
            <CommonSelect
              label="Item"
              value={txItemFilter}
              onChange={(e) => {
                setTxItemFilter(e.target.value)
                txPager.reset()
              }}
              placeholder="All items"
              options={txItemOptions}
              className="sm:w-56"
            />
            <div className="sm:ml-auto">
              <CommonDateRangeFilter
                value={txRange}
                onChange={(v) => {
                  setTxRange(v)
                  txPager.reset()
                }}
              />
            </div>
          </div>
          <CommonTable
            loading={isTxLoading}
            rowKey="id"
            pagination={txPager.props(extractTotal(txRes, transactions.length))}
            rows={transactions}
            columns={[
              {
                key: 'date',
                header: 'Date',
                primary: true,
                render: (t) => <span className="font-semibold text-text-primary">{formatDateTime(t.date)}</span>,
              },
              { key: 'itemName', header: 'Item', render: (t) => <span className="font-bold text-text-primary">{t.itemName}</span> },
              {
                key: 'type',
                header: 'Movement',
                render: (t) => (
                  <CommonBadge tone={String(t.type).includes('out') || t.type === 'issue' ? 'error' : 'success'}>
                    {STOCK_TX_LABELS[t.type] || t.type}
                  </CommonBadge>
                ),
              },
              { key: 'quantity', header: 'Qty', render: (t) => <span className="font-black">{t.quantity} {t.unit}</span> },
              {
                key: 'balanceAfter',
                header: 'Balance After',
                render: (t) => t.balanceAfter ?? t.balance ?? '—',
              },
              { key: 'performedBy', header: 'By' },
              { key: 'reason', header: 'Reason / Note', render: (t) => <span className="italic">{t.reason || t.notes || '—'}</span> },
            ]}
          />
        </>
      )}

      {activeTab === 'requests' && canManage && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <CommonSelect
              className="sm:w-56"
              label="Request Status"
              value={requestStatus}
              onChange={(e) => {
                setRequestStatus(e.target.value)
                reqPager.reset()
              }}
              placeholder="All statuses"
              options={['pending', 'approved', 'issued', 'rejected'].map((s) => ({
                value: s,
                label: s.charAt(0).toUpperCase() + s.slice(1),
              }))}
            />
            <CommonSelect
              className="sm:w-56"
              label="Requested By"
              value={requestedByFilter}
              onChange={(e) => {
                setRequestedByFilter(e.target.value)
                reqPager.reset()
              }}
              placeholder="All staff"
              options={requesterOptions}
            />
          </div>
          <CommonTable
            loading={isReqLoading}
            rowKey="id"
            pagination={reqPager.props(extractTotal(reqRes, requests.length))}
            rows={requests}
            onRowClick={(r) => setDetailRequest(r)}
            columns={[
              {
                key: 'requestDate',
                header: 'Requested',
                primary: true,
                render: (r) => <span className="font-semibold text-text-primary">{formatDateTime(r.requestDate)}</span>,
              },
              { key: 'requestedByName', header: 'Staff', render: (r) => <span className="font-bold text-text-primary">{r.requestedByName}</span> },
              { key: 'items', header: 'Items', render: (r) => summarizeLines(r.items) },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <CommonBadge tone={STOCK_REQUEST_STATUS_TONE[r.status] || 'neutral'} dot>
                    {r.status.toUpperCase()}
                  </CommonBadge>
                ),
              },
              {
                key: 'actions',
                header: 'Review',
                className: 'text-right',
                render: (r) => (
                  <CommonButton
                    size="sm"
                    variant={r.status === 'pending' || r.status === 'approved' ? 'primary' : 'outline'}
                    onClick={(e) => {
                      e.stopPropagation()
                      setDetailRequest(r)
                    }}
                  >
                    {r.status === 'pending' ? 'Review' : r.status === 'approved' ? 'Issue' : 'View'}
                  </CommonButton>
                ),
              },
            ]}
          />
        </>
      )}

      <AddStockItemModal
        open={showAddModal || Boolean(editingItem)}
        item={editingItem}
        submitting={createItemMutation.isPending || updateItemMutation.isPending}
        onClose={() => {
          setShowAddModal(false)
          setEditingItem(null)
        }}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <StockTransactionModal
        item={selectedStockForTx}
        txType={txType}
        submitting={receiptMutation.isPending || adjustMutation.isPending}
        onClose={() => setSelectedStockForTx(null)}
        onConfirm={handleTransaction}
      />

      <StockItemDetailsDrawer
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onEdit={canManage ? openEdit : undefined}
      />

      <StockRequestDetailsDrawer
        request={detailRequest}
        canReview={canManage}
        onClose={() => setDetailRequest(null)}
      />
    </div>
  )
}
