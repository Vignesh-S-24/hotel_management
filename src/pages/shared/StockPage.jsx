import { useState } from 'react'
import {
  Plus,
  MapPin,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { STOCK_CATEGORIES, ROLES } from '../../utils/constants'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CommonSearch from '../../components/common/CommonSearch'
import AddStockItemModal from './stock/AddStockItemModal'
import StockTransactionModal from './stock/StockTransactionModal'

export default function StockPage() {
  const { user } = useAuth()
  const { stockItems, addStockItem, recordStockTransaction } = useData()
const [activeCategory, setActiveCategory] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedStockForTx, setSelectedStockForTx] = useState(null)
  const [txType, setTxType] = useState('purchase') // 'purchase' | 'usage'

  const canManage = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  const filteredItems = stockItems.filter((item) => {
    if (activeCategory !== 'All' && item.category !== activeCategory) return false
    if (searchTerm && !item.name.toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const handleCreate = (data) => {
    addStockItem({
      name: data.name,
      category: data.category,
      openingStock: Number(data.openingStock),
      receivedStock: 0,
      usedStock: 0,
      minimumStock: Number(data.minimumStock),
      unit: data.unit,
      location: data.location,
    })
    toast.success('Stock Item Added')
  }

  const handleTransaction = (item, data) => {
    recordStockTransaction(item.id, {
      type: txType,
      quantity: Number(data.quantity),
      notes: data.notes,
    })
    toast.info(
      txType === 'purchase' ? 'Stock Received / Purchased' : 'Stock Usage Logged',
      `${data.quantity} ${item.unit} updated.`
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            Central Stock Management
          </h1>
        </div>

        {canManage && (
          <CommonButton
            variant="primary"
            icon={Plus}
            onClick={() => setShowAddModal(true)}
          >
            Add Stock Item
          </CommonButton>
        )}
      </div>



      {/* Search and Categories Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['All', ...STOCK_CATEGORIES].map((cat) => (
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

        <div className="w-full sm:w-64">
          <CommonSearch
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search stock item..."
          />
        </div>
      </div>

      {/* Stock Items Table with CommonTable */}
      <CommonTable
          columns={[
            {
              key: 'name',
              header: 'Item Name & Location',
              primary: true,
              render: (item) => (
                <div>
                  <div className="font-bold text-text-primary text-sm">{item.name}</div>
                  <div className="text-[11px] text-text-secondary flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" /> {item.location}
                  </div>
                </div>
              ),
            },
            {
              key: 'category',
              header: 'Category',
              render: (item) => (
                <span className="px-2 py-0.5 rounded font-medium text-[11px] bg-surface-muted border border-border">
                  {item.category}
                </span>
              ),
            },
            {
              key: 'openingStock',
              header: 'Opening Stock',
              render: (item) => `${item.openingStock} ${item.unit}`,
            },
            {
              key: 'receivedStock',
              header: '+ Received',
              render: (item) => <span className="text-emerald-700 font-semibold">+{item.receivedStock} {item.unit}</span>,
            },
            {
              key: 'usedStock',
              header: '- Used',
              render: (item) => <span className="text-rose-700 font-semibold">-{item.usedStock} {item.unit}</span>,
            },
            {
              key: 'availableStock',
              header: 'Available Stock',
              render: (item) => (
                <span className="font-black text-sm text-primary">
                  {item.availableStock} {item.unit}
                </span>
              ),
            },
            {
              key: 'minimumStock',
              header: 'Alert Level',
              render: (item) => {
                const isLow = item.availableStock <= item.minimumStock
                return isLow ? (
                  <CommonBadge tone="error">Low Stock Alert (&le; {item.minimumStock})</CommonBadge>
                ) : (
                  <span className="text-text-secondary text-[11px]">
                    Min: {item.minimumStock} {item.unit}
                  </span>
                )
              },
            },
            {
              key: 'actions',
              header: 'Stock Action',
              className: 'text-right',
              render: (item) => (
                <div className="flex items-center justify-end gap-1.5">
                  <CommonButton
                    variant="soft"
                    size="sm"
                    className="text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                    onClick={() => {
                      setSelectedStockForTx(item)
                      setTxType('purchase')
                    }}
                  >
                    + Receive
                  </CommonButton>
                  <CommonButton
                    variant="soft"
                    size="sm"
                    className="text-rose-700 bg-rose-50 hover:bg-rose-100"
                    onClick={() => {
                      setSelectedStockForTx(item)
                      setTxType('usage')
                    }}
                  >
                    - Consume
                  </CommonButton>
                </div>
              ),
            },
          ]}
          rows={filteredItems}
        />

      <AddStockItemModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreate={handleCreate}
      />

      <StockTransactionModal
        item={selectedStockForTx}
        txType={txType}
        onClose={() => setSelectedStockForTx(null)}
        onConfirm={handleTransaction}
      />
    </div>
  )
}
