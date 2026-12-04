import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import {
  Shirt,
  Send,
  RotateCcw,
  Plus,
  ArrowRight,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { LAUNDRY_CATEGORIES } from '../../utils/constants'
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'

export default function LaundryPage() {
  const {
    laundryItems,
    laundryTransactions,
    collectDirtyLaundry,
    dispatchLaundry,
    returnLaundry,
  } = useData()
  const toast = useToast()

  const [activeCategory, setActiveCategory] = useState('All')

  // Modals
  const [showCollectModal, setShowCollectModal] = useState(false)
  const [showDispatchModal, setShowDispatchModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)

  const collectSchema = yup.object({
    itemId: yup.string().required('Laundry item is required'),
    qty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  })

  const dispatchSchema = yup.object({
    itemId: yup.string().required('Laundry item is required'),
    qty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
    vendorName: yup.string().trim().required('Vendor name is required'),
  })

  const returnSchema = yup.object({
    itemId: yup.string().required('Laundry item is required'),
    returnedQty: yup.number().typeError('Must be a number').required('Returned quantity is required').min(1, 'Minimum is 1'),
    damagedQty: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
    missingQty: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
    notes: yup.string().trim(),
  })

  const collectForm = useForm({
    resolver: yupResolver(collectSchema),
    defaultValues: { itemId: laundryItems[0]?.id || '', qty: '' },
  })

  const dispatchForm = useForm({
    resolver: yupResolver(dispatchSchema),
    defaultValues: { itemId: laundryItems[0]?.id || '', qty: '', vendorName: 'Royal Cleaners & Laundry Ltd.' },
  })

  const returnForm = useForm({
    resolver: yupResolver(returnSchema),
    defaultValues: { itemId: laundryItems[0]?.id || '', returnedQty: '', damagedQty: 0, missingQty: 0, notes: '' },
  })

  const filteredItems = laundryItems.filter(
    (i) => activeCategory === 'All' || i.category === activeCategory
  )

  const handleCollect = (data) => {
    collectDirtyLaundry(data.itemId, data.qty)
    toast.success('Dirty Laundry Collected', `${data.qty} items recorded.`)
    setShowCollectModal(false)
    collectForm.reset({ itemId: laundryItems[0]?.id || '', qty: '' })
  }

  const handleDispatch = (data) => {
    dispatchLaundry(data.itemId, data.qty, data.vendorName)
    toast.info('Laundry Dispatched', `${data.qty} items sent to ${data.vendorName}`)
    setShowDispatchModal(false)
    dispatchForm.reset({ itemId: laundryItems[0]?.id || '', qty: '', vendorName: 'Royal Cleaners & Laundry Ltd.' })
  }

  const handleReturn = (data) => {
    returnLaundry(data.itemId, {
      returnedQty: data.returnedQty,
      damagedQty: data.damagedQty,
      missingQty: data.missingQty,
      notes: data.notes,
    })
    toast.success('Laundry Returned & Fresh Stock Updated', `${data.returnedQty} fresh items added to stock.`)
    setShowReturnModal(false)
    returnForm.reset({ itemId: laundryItems[0]?.id || '', returnedQty: '', damagedQty: 0, missingQty: 0, notes: '' })
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <Shirt className="w-7 h-7 text-primary" />
            Laundry Management
          </h1>
          <p className="text-sm text-text-muted">
            Track full lifecycle: Dirty Linen → Send to Vendor → Return (Damage/Missing) → Fresh Stock.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <CommonButton
            variant="secondary"
            icon={Plus}
            className="text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200"
            onClick={() => {
              collectForm.setValue('itemId', laundryItems[0]?.id || '')
              setShowCollectModal(true)
            }}
          >
            Collect Dirty
          </CommonButton>
          <CommonButton
            variant="primary"
            icon={Send}
            onClick={() => {
              dispatchForm.setValue('itemId', laundryItems[0]?.id || '')
              setShowDispatchModal(true)
            }}
          >
            Send for Laundry
          </CommonButton>
          <CommonButton
            variant="success"
            icon={RotateCcw}
            onClick={() => {
              returnForm.setValue('itemId', laundryItems[0]?.id || '')
              setShowReturnModal(true)
            }}
          >
            Receive Return
          </CommonButton>
        </div>
      </div>

      {/* Workflow Diagram Banner */}
      <div className="bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-emerald-500/10 border border-border rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-text-primary">
          <span>Workflow:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-medium">
          <CommonBadge tone="warning">1. Dirty Laundry</CommonBadge>
          <ArrowRight className="w-3.5 h-3.5 text-text-secondary" />
          <CommonBadge tone="info">2. Send for Laundry</CommonBadge>
          <ArrowRight className="w-3.5 h-3.5 text-text-secondary" />
          <CommonBadge tone="violet">3. Return & Damage Check</CommonBadge>
          <ArrowRight className="w-3.5 h-3.5 text-text-secondary" />
          <CommonBadge tone="success" className="font-bold">4. Fresh Laundry (+ Stock Auto-Updated)</CommonBadge>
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
          <h2 className="text-sm font-bold text-text">Current Laundry Stock Status</h2>
          <span className="text-xs text-text-muted">Updated in real-time</span>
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
                      dispatchForm.setValue('itemId', item.id)
                      setShowDispatchModal(true)
                    }}
                    className="text-primary hover:underline font-semibold mr-3"
                  >
                    Send
                  </button>
                  <button
                    onClick={() => {
                      returnForm.setValue('itemId', item.id)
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
        <h2 className="text-sm font-bold text-text mb-3">Recent Laundry Transactions & Reconciliation</h2>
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

      {/* Collect Dirty Modal with CommonModal */}
      <CommonModal
        open={showCollectModal}
        onClose={() => setShowCollectModal(false)}
        title="Collect Dirty Laundry"
        description="Record dirty items gathered from hotel rooms."
      >
        <form onSubmit={collectForm.handleSubmit(handleCollect)} noValidate className="space-y-4">
          <Controller
            name="itemId"
            control={collectForm.control}
            render={({ field }) => (
              <CommonSelect
                label="Laundry Item"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={collectForm.formState.errors.itemId?.message}
                options={laundryItems.map((i) => ({
                  value: i.id,
                  label: `${i.name} (${i.category})`,
                }))}
              />
            )}
          />

          <Controller
            name="qty"
            control={collectForm.control}
            render={({ field }) => (
              <CommonInput
                label="Collected Quantity (pcs)"
                type="number"
                min="1"
                required
                {...field}
                error={collectForm.formState.errors.qty?.message}
                placeholder="e.g. 25"
              />
            )}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setShowCollectModal(false)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="primary"
            >
              Confirm Dirty Collection
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      {/* Send for Laundry Modal with CommonModal */}
      <CommonModal
        open={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        title="Dispatch Laundry for Washing"
        description="Hand over dirty laundry to external laundry vendor."
      >
        <form onSubmit={dispatchForm.handleSubmit(handleDispatch)} noValidate className="space-y-4">
          <Controller
            name="itemId"
            control={dispatchForm.control}
            render={({ field }) => (
              <CommonSelect
                label="Laundry Item"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={dispatchForm.formState.errors.itemId?.message}
                options={laundryItems.map((i) => ({
                  value: i.id,
                  label: `${i.name} (Dirty Available: ${i.dirtyQty} pcs)`,
                }))}
              />
            )}
          />

          <Controller
            name="qty"
            control={dispatchForm.control}
            render={({ field }) => (
              <CommonInput
                label="Dispatch Quantity (pcs)"
                type="number"
                min="1"
                required
                {...field}
                error={dispatchForm.formState.errors.qty?.message}
                placeholder="e.g. 40"
              />
            )}
          />

          <Controller
            name="vendorName"
            control={dispatchForm.control}
            render={({ field }) => (
              <CommonInput
                label="Laundry Vendor Name"
                required
                {...field}
                error={dispatchForm.formState.errors.vendorName?.message}
              />
            )}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setShowDispatchModal(false)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="primary"
            >
              Send for Laundry
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      {/* Laundry Return Modal with CommonModal */}
      <CommonModal
        open={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        title="Receive Laundry Return"
        description="Returned fresh items are added automatically to fresh inventory stock."
      >
        <form onSubmit={returnForm.handleSubmit(handleReturn)} noValidate className="space-y-4">
          <Controller
            name="itemId"
            control={returnForm.control}
            render={({ field }) => (
              <CommonSelect
                label="Laundry Item"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={returnForm.formState.errors.itemId?.message}
                options={laundryItems.map((i) => ({
                  value: i.id,
                  label: `${i.name} (With vendor: ${i.sentQty} pcs)`,
                }))}
              />
            )}
          />

          <Controller
            name="returnedQty"
            control={returnForm.control}
            render={({ field }) => (
              <CommonInput
                label="Accepted Fresh Quantity (pcs)"
                type="number"
                min="0"
                required
                {...field}
                error={returnForm.formState.errors.returnedQty?.message}
                placeholder="e.g. 38"
              />
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="damagedQty"
              control={returnForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Damaged Items (pcs)"
                  type="number"
                  min="0"
                  {...field}
                  error={returnForm.formState.errors.damagedQty?.message}
                />
              )}
            />

            <Controller
              name="missingQty"
              control={returnForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Missing Items (pcs)"
                  type="number"
                  min="0"
                  {...field}
                  error={returnForm.formState.errors.missingQty?.message}
                />
              )}
            />
          </div>

          <Controller
            name="notes"
            control={returnForm.control}
            render={({ field }) => (
              <CommonInput
                label="Reconciliation Notes"
                {...field}
                error={returnForm.formState.errors.notes?.message}
                placeholder="e.g. 2 torn pillow covers billed to vendor"
              />
            )}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setShowReturnModal(false)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="success"
            >
              Accept & Update Fresh Stock
            </CommonButton>
          </div>
        </form>
      </CommonModal>
    </div>
  )
}
