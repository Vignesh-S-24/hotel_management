import { useState } from 'react'
import {
  Package,
  PlusCircle,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Send,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import { toast } from 'react-toastify'
import RequestStockModal from './modals/RequestStockModal'
import ReportWastageModal from './modals/ReportWastageModal'
export default function MyStockRequests() {
  const { user } = useAuth()
  const {
    housekeeperStock,
    stockRequests,
    requestStock,
    recordWastage,
  } = useData()
// Filter personal stock for this logged-in HK staff
  const myStock = (housekeeperStock || []).filter(
    (h) => h.housekeeperId === user?.staffId || h.housekeeperId === 's-hk1'
  )

  const myRequests = (stockRequests || []).filter(
    (sr) => sr.housekeeperId === user?.staffId || sr.housekeeperId === 's-hk1'
  )

  const [showRequestModal, setShowRequestModal] = useState(false)
  const [selectedStockItem, setSelectedStockItem] = useState(null)

  // Wastage Modal
  const [showWastageModal, setShowWastageModal] = useState(false)
  const [wastageItem, setWastageItem] = useState(null)

  const handleOpenRequest = (item) => {
    // Critical Section 15 Business Rule Check:
    if (Number(item.currentStock) > 0) {
      toast.error('Request Blocked by System Rule')
      return
    }
    setSelectedStockItem(item)
    setShowRequestModal(true)
  }

  const handleSubmitRequest = (data) => {
    if (!selectedStockItem) return

    const res = requestStock({
      itemId: selectedStockItem.itemId,
      requestedQuantity: Number(data.qty),
      requestReason: data.reason,
    })

    if (!res.ok) {
      toast.error('Stock Request Denied')
      return
    }

    toast.success('Stock Request Submitted')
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
                  <span
                    className={`font-black text-sm px-2 py-0.5 rounded ${
                      isZero ? 'bg-rose-500/10 text-rose-600' : 'bg-emerald-500/10 text-emerald-600'
                    }`}
                  >
                    {item.currentStock}
                  </span>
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
                    <CommonButton
                      size="sm"
                      onClick={() => handleOpenRequest(item)}
                      disabled={!isZero}
                      title={!isZero ? 'Stock Request is disabled because balance is greater than zero' : 'Request replenishment'}
                    >
                      Request Stock
                    </CommonButton>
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
          columns={[
            {
              key: 'requestDate',
              header: 'Requested Date',
              primary: true,
              render: (req) => new Date(req.requestDate).toLocaleDateString(),
            },
            { key: 'itemName', header: 'Item', render: (req) => <span className="font-bold text-text-primary">{req.itemName}</span> },
            { key: 'requestedQuantity', header: 'Requested Qty', render: (req) => <span className="font-semibold text-text-primary">{req.requestedQuantity}</span> },
            { key: 'approvedQuantity', header: 'Approved Qty', render: (req) => req.approvedQuantity ?? '—' },
            { key: 'issuedQuantity', header: 'Issued Qty', render: (req) => <span className="font-bold text-emerald-600">{req.issuedQuantity ?? '—'}</span> },
            {
              key: 'status',
              header: 'Status',
              render: (req) => (
                <CommonBadge
                  tone={
                    req.status === 'issued'
                      ? 'success'
                      : req.status === 'approved'
                      ? 'info'
                      : req.status === 'rejected'
                      ? 'error'
                      : 'warning'
                  }
                >
                  {req.status.toUpperCase()}
                </CommonBadge>
              ),
            },
            { key: 'approver', header: 'Approver', render: (req) => req.approver ?? 'Pending' },
            { key: 'requestReason', header: 'Reason', render: (req) => <span className="italic">{req.requestReason}</span> },
          ]}
          rows={myRequests}
        />
      </div>

      <RequestStockModal
        open={showRequestModal}
        item={selectedStockItem}
        onClose={() => setShowRequestModal(false)}
        onSubmitRequest={handleSubmitRequest}
      />

      <ReportWastageModal
        open={showWastageModal}
        item={wastageItem}
        onClose={() => setShowWastageModal(false)}
        onSubmitWastage={handleSubmitWastage}
      />
    </div>
  )
}
