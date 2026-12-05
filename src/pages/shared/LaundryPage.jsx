import { useState } from 'react'
import {
  Send,
  RotateCcw,
  Plus,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { LAUNDRY_CATEGORIES } from '../../utils/constants'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CollectLaundryModal from './laundry/CollectLaundryModal'
import DispatchLaundryModal from './laundry/DispatchLaundryModal'
import ReturnLaundryModal from './laundry/ReturnLaundryModal'

export default function LaundryPage() {
  const {
    laundryItems,
    laundryTransactions,
    collectDirtyLaundry,
    dispatchLaundry,
    returnLaundry,
  } = useData()
const [activeCategory, setActiveCategory] = useState('All')

  // Modals
  const [showCollectModal, setShowCollectModal] = useState(false)
  const [showDispatchModal, setShowDispatchModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState('')

  const filteredItems = laundryItems.filter(
    (i) => activeCategory === 'All' || i.category === activeCategory
  )

  const handleCollect = (data) => {
    collectDirtyLaundry(data.itemId, data.qty)
    toast.success('Dirty Laundry Collected')
  }

  const handleDispatch = (data) => {
    dispatchLaundry(data.itemId, data.qty, data.vendorName)
    toast.info('Laundry Dispatched')
  }

  const handleReturn = (data) => {
    returnLaundry(data.itemId, {
      returnedQty: data.returnedQty,
      damagedQty: data.damagedQty,
      missingQty: data.missingQty,
      notes: data.notes,
    })
    toast.success('Laundry Returned & Fresh Stock Updated')
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            Laundry Management
          </h1>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <CommonButton
            variant="secondary"
            icon={Plus}
            className="text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200"
            onClick={() => setShowCollectModal(true)}
          >
            Collect Dirty
          </CommonButton>
          <CommonButton
            variant="primary"
            icon={Send}
            onClick={() => {
              setSelectedItemId(laundryItems[0]?.id || '')
              setShowDispatchModal(true)
            }}
          >
            Send for Laundry
          </CommonButton>
          <CommonButton
            variant="success"
            icon={RotateCcw}
            onClick={() => {
              setSelectedItemId(laundryItems[0]?.id || '')
              setShowReturnModal(true)
            }}
          >
            Receive Return
          </CommonButton>
        </div>
      </div>

      {/* Category filter */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-border pb-3">
        {['All', ...LAUNDRY_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-primary text-white'
                : 'bg-surface border border-border text-text-muted hover:text-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Live Laundry Items Table */}
      <div className="space-y-3">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
            <h2 className="text-sm font-bold text-text-primary">Laundry stock</h2>
          </div>
        </div>

        <CommonTable
          columns={[
            {
              key: 'name',
              header: 'Item Name',
              render: (item) => <span className="font-bold text-text-primary">{item.name}</span>,
            },
            {
              key: 'category',
              header: 'Category',
              render: (item) => (
                <span className="px-2 py-0.5 rounded bg-surface-muted border border-border text-[11px]">
                  {item.category}
                </span>
              ),
            },
            {
              key: 'dirtyQty',
              header: 'Dirty Qty',
              render: (item) => (
                <span className="font-bold text-amber-600 bg-amber-500/10 px-2 py-1 rounded">
                  {item.dirtyQty} pcs
                </span>
              ),
            },
            {
              key: 'sentQty',
              header: 'Sent for Wash',
              render: (item) => (
                <span className="font-bold text-blue-600 bg-blue-500/10 px-2 py-1 rounded">
                  {item.sentQty} pcs
                </span>
              ),
            },
            {
              key: 'freshQty',
              header: 'Fresh Stock',
              render: (item) => (
                <span className="font-black text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded">
                  {item.freshQty} pcs
                </span>
              ),
            },
            {
              key: 'minStock',
              header: 'Min Stock Alert',
              render: (item) =>
                item.freshQty <= item.minimumStock ? (
                  <CommonBadge tone="error">Low Stock (&le; {item.minimumStock})</CommonBadge>
                ) : (
                  <span className="text-text-secondary text-[11px]">Min: {item.minimumStock} pcs</span>
                ),
            },
            {
              key: 'actions',
              header: 'Actions',
              className: 'text-right',
              render: (item) => (
                <div className="text-right">
                  <button
                    onClick={() => {
                      setSelectedItemId(item.id)
                      setShowDispatchModal(true)
                    }}
                    className="text-primary hover:underline font-semibold mr-3"
                  >
                    Send
                  </button>
                  <button
                    onClick={() => {
                      setSelectedItemId(item.id)
                      setShowReturnModal(true)
                    }}
                    className="text-success hover:underline font-semibold"
                  >
                    Return
                  </button>
                </div>
              ),
            },
          ]}
          rows={filteredItems}
          rowKey="id"
        />
      </div>

      {/* Laundry Audit & Return Transactions */}
      <div className="bg-surface rounded-lg border border-border p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
          <h2 className="text-sm font-bold text-text-primary">Recent laundry activity</h2>
        </div>
        <div className="space-y-3">
          {laundryTransactions.map((tx) => (
            <div
              key={tx.id}
              className="p-3.5 rounded-xl border border-border bg-surface-muted flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <CommonBadge
                    tone={
                      tx.type === 'dispatch'
                        ? 'info'
                        : tx.type === 'return'
                        ? 'success'
                        : 'warning'
                    }
                    className="uppercase"
                  >
                    {tx.type}
                  </CommonBadge>
                  <span className="font-bold text-text-primary">{tx.itemName}</span>
                  <span className="text-text-secondary">({tx.category})</span>
                </div>
                <div className="text-[11px] text-text-secondary mt-1">
                  Responsible: <strong className="text-text-primary">{tx.responsibleEmployee}</strong> • Vendor: {tx.vendorName}
                  {tx.notes && <span className="italic"> — "{tx.notes}"</span>}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-bold text-text-primary text-sm">
                  {tx.quantity} pcs
                </span>
                {tx.type === 'return' && (tx.damagedQty > 0 || tx.missingQty > 0) && (
                  <div className="flex gap-1.5 text-[10px] font-semibold">
                    {tx.damagedQty > 0 && (
                      <CommonBadge tone="error">Damaged: {tx.damagedQty}</CommonBadge>
                    )}
                    {tx.missingQty > 0 && (
                      <CommonBadge tone="warning">Missing: {tx.missingQty}</CommonBadge>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <CollectLaundryModal
        open={showCollectModal}
        onClose={() => setShowCollectModal(false)}
        laundryItems={laundryItems}
        onCollect={handleCollect}
      />

      <DispatchLaundryModal
        open={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        laundryItems={laundryItems}
        defaultItemId={selectedItemId}
        onDispatch={handleDispatch}
      />

      <ReturnLaundryModal
        open={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        laundryItems={laundryItems}
        defaultItemId={selectedItemId}
        onReturn={handleReturn}
      />
    </div>
  )
}
