import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import {
  Boxes,
  Plus,
  MapPin,
  Search,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { STOCK_CATEGORIES, ROLES } from '../../utils/constants'
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import CommonSearch from '../../components/common/CommonSearch'

export default function StockPage() {
  const { user } = useAuth()
  const { stockItems, addStockItem, recordStockTransaction } = useData()
  const toast = useToast()

  const [activeCategory, setActiveCategory] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedStockForTx, setSelectedStockForTx] = useState(null)
  const [txType, setTxType] = useState('purchase') // 'purchase' | 'usage'

  const createSchema = yup.object({
    name: yup.string().trim().required('Item name is required').min(2, 'Enter at least 2 characters'),
    category: yup.string().required('Category is required'),
    unit: yup.string().trim().required('Unit is required'),
    openingStock: yup.number().typeError('Must be a number').required('Opening stock is required').min(0, 'Cannot be negative'),
    minimumStock: yup.number().typeError('Must be a number').required('Min threshold is required').min(1, 'Minimum is 1'),
    location: yup.string().trim(),
  })

  const txSchema = yup.object({
    quantity: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum quantity is 1'),
    notes: yup.string().trim(),
  })

  const createForm = useForm({
    resolver: yupResolver(createSchema),
    defaultValues: {
      name: '',
      category: 'Laundry',
      openingStock: 50,
      minimumStock: 20,
      unit: 'pcs',
      location: 'Main Store',
    },
  })

  const txForm = useForm({
    resolver: yupResolver(txSchema),
    defaultValues: { quantity: '', notes: '' },
  })

  const canManage = user.role === ROLES.OWNER || user.role === ROLES.SUPERVISOR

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
    toast.success('Stock Item Added', `${data.name} created under ${data.category}`)
    setShowAddModal(false)
    createForm.reset()
  }

  const handleTransaction = (data) => {
    if (!selectedStockForTx) return
    recordStockTransaction(selectedStockForTx.id, {
      type: txType,
      quantity: Number(data.quantity),
      notes: data.notes,
    })
    toast.info(
      txType === 'purchase' ? 'Stock Received / Purchased' : 'Stock Usage Logged',
      `${data.quantity} ${selectedStockForTx.unit} updated.`
    )
    setSelectedStockForTx(null)
    txForm.reset()
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <Boxes className="w-7 h-7 text-primary" />
            Central Stock Management
          </h1>
          <p className="text-sm text-text-muted">
            Categories: Laundry, EB (Electricity), Plumbing, Others. Stock Formula: Available = Opening + Received - Used.
          </p>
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

      {/* Stock Formula Banner */}
      <div className="bg-primary-soft/40 border border-primary/20 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-text-primary">
          <span className="p-1 rounded bg-primary text-white font-mono text-[10px]">FORMULA</span>
          <span>Automatic Central Stock Calculation:</span>
        </div>
        <div className="flex items-center gap-2 font-bold text-sm text-primary">
          <span>Available Stock = Opening Stock + Received Stock – Used Stock</span>
        </div>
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
                      txForm.reset({ quantity: '', notes: '' })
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
                      txForm.reset({ quantity: '', notes: '' })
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

      {/* Modal: Add Stock Item with CommonModal */}
      <CommonModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Central Stock Item"
        description="Create centralized inventory record across hotel operations."
      >
        <form onSubmit={createForm.handleSubmit(handleCreate)} noValidate className="space-y-4">
          <Controller
            name="name"
            control={createForm.control}
            render={({ field }) => (
              <CommonInput
                label="Item Name"
                required
                {...field}
                error={createForm.formState.errors.name?.message}
                placeholder="e.g. 15W LED Tubes / PVC Pipe Connectors"
              />
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="category"
              control={createForm.control}
              render={({ field }) => (
                <CommonSelect
                  label="Category"
                  required
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  error={createForm.formState.errors.category?.message}
                  options={STOCK_CATEGORIES.map((c) => ({ value: c, label: c }))}
                />
              )}
            />

            <Controller
              name="unit"
              control={createForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Unit"
                  required
                  {...field}
                  error={createForm.formState.errors.unit?.message}
                  placeholder="pcs / units / cans"
                />
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="openingStock"
              control={createForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Opening Stock"
                  type="number"
                  min="0"
                  required
                  {...field}
                  error={createForm.formState.errors.openingStock?.message}
                />
              )}
            />

            <Controller
              name="minimumStock"
              control={createForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Min Stock Threshold"
                  type="number"
                  min="1"
                  required
                  {...field}
                  error={createForm.formState.errors.minimumStock?.message}
                />
              )}
            />
          </div>

          <Controller
            name="location"
            control={createForm.control}
            render={({ field }) => (
              <CommonInput
                label="Storage Location"
                {...field}
                error={createForm.formState.errors.location?.message}
                placeholder="e.g. Electrical Storage Room #2"
              />
            )}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="primary"
            >
              Create Item
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      {/* Modal: Record Transaction with CommonModal */}
      <CommonModal
        open={Boolean(selectedStockForTx)}
        onClose={() => setSelectedStockForTx(null)}
        title={txType === 'purchase' ? 'Receive / Purchase Stock' : 'Log Stock Usage'}
        description={`${selectedStockForTx?.name} (${selectedStockForTx?.category})`}
      >
        <form onSubmit={txForm.handleSubmit(handleTransaction)} noValidate className="space-y-4">
          <Controller
            name="quantity"
            control={txForm.control}
            render={({ field }) => (
              <CommonInput
                label={`Quantity (${selectedStockForTx?.unit})`}
                type="number"
                min="1"
                required
                {...field}
                error={txForm.formState.errors.quantity?.message}
                placeholder="e.g. 10"
              />
            )}
          />

          <Controller
            name="notes"
            control={txForm.control}
            render={({ field }) => (
              <CommonInput
                label="Usage / Purchase Note"
                {...field}
                error={txForm.formState.errors.notes?.message}
                placeholder="e.g. Replaced faulty switches on Floor 3"
              />
            )}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setSelectedStockForTx(null)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant={txType === 'purchase' ? 'success' : 'danger'}
            >
              Confirm
            </CommonButton>
          </div>
        </form>
      </CommonModal>
    </div>
  )
}
