import { useMemo, useState } from 'react'
import { AlertTriangle, PlusCircle } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import {
  useCreateStockRequest,
  useMyStock,
  useStockItems,
  useStockRequests,
} from '../../hooks/stock/useStockHooks'
import { extractList, extractTotal, getId } from '../../utils/apiData'
import { formatDate } from '../../utils/formatDate'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import { toast } from 'react-toastify'
import RequestStockModal from './modals/RequestStockModal'
import ReportWastageModal from './modals/ReportWastageModal'
import StockRequestDetailsDrawer from '../shared/stock/StockRequestDetailsDrawer'
import {
  STOCK_REQUEST_STATUS_TONE,
  normalizeMyStock,
  normalizeStockItem,
  normalizeStockRequest,
} from '../shared/stock/stockUtils'

export default function MyStockRequests() {
  const { user } = useAuth()
  // Wastage has no endpoint in api-docs.json yet, so it stays on the local store.
  const { recordWastage } = useData()
  const userId = getId(user)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [showRequestModal, setShowRequestModal] = useState(false)
  const [selectedStockItem, setSelectedStockItem] = useState(null)
  const [detailRequest, setDetailRequest] = useState(null)

  // Wastage Modal
  const [showWastageModal, setShowWastageModal] = useState(false)
  const [wastageItem, setWastageItem] = useState(null)

  // GET /stock/my-stock: personal issued balances (server scopes to the signed-in employee)
  const { data: myStockRes, isLoading: isMyStockLoading } = useMyStock()
  // GET /stock/requests?requestedBy=<me>
  const { data: requestsRes, isLoading: isRequestsLoading } = useStockRequests(
    { page, limit: pageSize, ...(userId ? { requestedBy: userId } : {}) },
    { enabled: Boolean(userId) },
  )
  // Central catalogue, loaded only when requesting an item not yet in personal stock
  const isPickingItem = showRequestModal && !selectedStockItem
  const { data: catalogueRes, isLoading: isCatalogueLoading } = useStockItems(
    { page: 1, limit: 100 },
    { enabled: isPickingItem },
  )
  const createRequestMutation = useCreateStockRequest()

  const myStock = useMemo(
    () => extractList(myStockRes, 'stock', 'items', 'myStock', 'balances').map(normalizeMyStock),
    [myStockRes],
  )
  const myRequests = useMemo(
    () => extractList(requestsRes, 'requests', 'stockRequests').map(normalizeStockRequest),
    [requestsRes],
  )
  const totalRequests = extractTotal(requestsRes, myRequests.length)

  // Zero-balance rule: only items with no personal balance can be requested.
  const requestableOptions = useMemo(() => {
    const heldIds = new Set(myStock.filter((s) => s.currentStock > 0).map((s) => s.itemId))
    return extractList(catalogueRes, 'items', 'stockItems', 'stock')
      .map(normalizeStockItem)
      .filter((s) => s.isActive && !heldIds.has(s.id))
      .map((s) => ({ value: s.id, label: `${s.name} (${s.unit ?? ''})`, unit: s.unit }))
  }, [catalogueRes, myStock])

  const handleOpenRequest = (item) => {
    // Critical Section 15 Business Rule Check:
    if (Number(item.currentStock) > 0) {
      toast.error('Request Blocked by System Rule')
      return
    }
    setSelectedStockItem(item)
    setShowRequestModal(true)
  }

  const handleSubmitRequest = async (payload) => {
    try {
      await createRequestMutation.mutateAsync(payload)
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleSubmitWastage = (data) => {
    if (!wastageItem) return

    recordWastage({
      itemId: wastageItem.itemId,
      quantity: Number(data.qty),
      unit: wastageItem.unit,
      reason: data.reason,
      notes: data.notes,
    })

    toast.warning('Wastage Recorded')
  }

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            Housekeeper Personal Stock & Replenishment
          </h1>
        </div>
        {can(user, MODULES.STOCK_REQUESTS, ACTIONS.CREATE) && (
          <CommonButton
            icon={PlusCircle}
            onClick={() => {
              setSelectedStockItem(null)
              setShowRequestModal(true)
            }}
          >
            New Stock Request
          </CommonButton>
        )}
      </div>

      {/* Zero Balance Business Rule Callout */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3 text-xs">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-amber-700 dark:text-amber-400">
            Mandatory Thai Residency Business Rule (Section 15)
          </p>
          <p className="text-text-secondary mt-0.5">
            Housekeepers can request additional stock <strong>ONLY when the current balance of that item is exactly ZERO (0)</strong>. If balance &gt; 0, the request action is automatically disabled by the system.
          </p>
        </div>
      </div>

      {/* Current Personal Stock Table with CommonTable */}
      <div className="space-y-3">
        <div className="p-3.5 border-b border-border bg-surface-muted/40 flex items-center justify-between">
          <span className="text-xs font-bold text-text-primary">My Trolley / Caddy Stock Items</span>
          <CommonBadge tone="neutral">Assigned to: {user?.name}</CommonBadge>
        </div>
        <CommonTable
          loading={isMyStockLoading}
          rowKey="id"
          columns={[
            {
              key: 'itemName',
              header: 'Item Name',
              primary: true,
              render: (item) => <span className="font-bold text-text-primary">{item.itemName}</span>,
            },
            { key: 'category', header: 'Category' },
            {
              key: 'currentStock',
              header: 'Current Balance',
              render: (item) => {
                const isZero = Number(item.currentStock) === 0
                return (
                  <div className="flex justify-end">
                    <CommonActionMenu
                      label={`Actions for ${item.itemName}`}
                      items={[
                        {
                          label: 'Request stock',
                          icon: PlusCircle,
                          disabled: !isZero,
                          title: isZero ? 'Request replenishment' : 'Available only when your balance is 0',
                          onClick: () => handleOpenRequest(item),
                        },
                        {
                          label: 'Report wastage',
                          icon: AlertTriangle,
                          tone: 'danger',
                          onClick: () => {
                            setWastageItem(item)
                            setShowWastageModal(true)
                          },
                        },
                      ]}
                    />
                  </div>
                )
              },
            },
            { key: 'unit', header: 'Unit' },
            {
              key: 'zeroBalanceStatus',
              header: 'Zero-Balance Status',
              render: (item) => {
                const isZero = Number(item.currentStock) === 0
                return isZero ? (
                  <CommonBadge tone="error" dot>0 Balance (Eligible for Request)</CommonBadge>
                ) : (
                  <CommonBadge tone="neutral">Balance &gt; 0 (Request Locked)</CommonBadge>
                )
              },
            },
            {
              key: 'actions',
              header: 'Actions',
              className: 'text-right',
              render: (item) => {
                const isZero = Number(item.currentStock) === 0
                return (
                  <div className="flex items-center justify-end gap-2">
                    {can(user, MODULES.STOCK_REQUESTS, ACTIONS.CREATE) && (
                      <CommonButton
                        size="sm"
                        onClick={() => handleOpenRequest(item)}
                        disabled={!isZero}
                        title={!isZero ? 'Stock Request is disabled because balance is greater than zero' : 'Request replenishment'}
                      >
                        Request Stock
                      </CommonButton>
                    )}
                    <CommonButton
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setWastageItem(item)
                        setShowWastageModal(true)
                      }}
                    >
                      Report Wastage
                    </CommonButton>
                  </div>
                )
              },
            },
          ]}
          rows={myStock}
        />
      </div>

      {/* Stock Request History with CommonTable */}
      <div className="space-y-3">
        <div className="p-3.5 border-b border-border bg-surface-muted/40">
          <h2 className="text-xs font-bold text-text-primary">Stock Request Audit History</h2>
        </div>
        <CommonTable
          loading={isRequestsLoading}
          rowKey="id"
          onRowClick={(req) => setDetailRequest(req)}
          pagination={{
            page,
            pageSize,
            total: totalRequests,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size)
              setPage(1)
            },
          }}
          columns={[
            {
              key: 'requestDate',
              header: 'Requested Date',
              primary: true,
              render: (req) => formatDate(req.requestDate),
            },
            {
              key: 'items',
              header: 'Items (Requested / Approved / Issued)',
              render: (req) => (
                <div className="space-y-0.5">
                  {req.items.map((l) => (
                    <div key={l.stockItemId || l.itemName} className="text-xs">
                      <span className="font-bold text-text-primary">{l.itemName}</span>{' '}
                      <span className="text-text-secondary">
                        {l.requestedQuantity} / {l.approvedQuantity ?? '—'} /{' '}
                        <span className="font-bold text-emerald-600">{l.issuedQuantity ?? '—'}</span>
                      </span>
                    </div>
                  ))}
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (req) => (
                <CommonBadge tone={STOCK_REQUEST_STATUS_TONE[req.status] || 'warning'}>
                  {req.status.toUpperCase()}
                </CommonBadge>
              ),
            },
            { key: 'approver', header: 'Approver', render: (req) => req.reviewedByName ?? 'Pending' },
            { key: 'notes', header: 'Reason', render: (req) => <span className="italic">{req.notes || '—'}</span> },
            {
              key: 'reviewNotes',
              header: 'Review Notes',
              render: (req) => <span className="italic">{req.reviewNotes || '—'}</span>,
            },
          ]}
          rows={myRequests}
        />
      </div>

      <RequestStockModal
        open={showRequestModal}
        item={selectedStockItem}
        itemOptions={requestableOptions}
        optionsLoading={isPickingItem && isCatalogueLoading}
        submitting={createRequestMutation.isPending}
        onClose={() => {
          setShowRequestModal(false)
          setSelectedStockItem(null)
        }}
        onSubmitRequest={handleSubmitRequest}
      />

      <StockRequestDetailsDrawer request={detailRequest} onClose={() => setDetailRequest(null)} />

      <ReportWastageModal
        open={showWastageModal}
        item={wastageItem}
        onClose={() => setShowWastageModal(false)}
        onSubmitWastage={handleSubmitWastage}
      />
    </div>
  )
}
