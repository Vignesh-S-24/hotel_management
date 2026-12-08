import { useMemo, useState } from 'react'
import { Plus, Minus, Pencil, Trash2, Eye } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  useCreateSupplyItem,
  useDeleteSupplyItem,
  useLogSupplyUsage,
  useSupplyItems,
  useSupplyUsageReport,
  useUpdateSupplyItem,
} from '../../hooks/supplies/useSuppliesHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useDebounce } from '../../hooks/useDebounce'
import { extractList, extractTotal, getId } from '../../utils/apiData'
import { STOCK_CATEGORIES } from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonSearch from '../../components/common/CommonSearch'
import CommonSelect from '../../components/common/CommonSelect'
import CommonPagination from '../../components/common/CommonPagination'
import CommonTable from '../../components/common/CommonTable'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import CommonDateRangeFilter, { getPresetRange } from '../../components/common/CommonDateRangeFilter'
import SupplyQuantityModal from './supplies/SupplyQuantityModal'
import SupplyItemFormModal from './supplies/SupplyItemFormModal'
import SupplyItemDetails from './supplies/SupplyItemDetails'

const STOCK_FILTERS = [
  { value: '', label: 'All stock levels' },
  { value: 'true', label: 'Low stock only' },
]

export default function SuppliesPage() {
  const { user } = useAuth()

  // Filters + pagination (GET /supplies)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [lowStock, setLowStock] = useState('')
  const debouncedSearch = useDebounce(search, 400)

  const listParams = {
    page,
    limit: pageSize,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(category ? { category } : {}),
    ...(lowStock ? { lowStock } : {}),
  }
  const { data: suppliesRes, isLoading } = useSupplyItems(listParams)

  // Usage report (GET /supplies/usage/report)
  const [range, setRange] = useState(() => ({ preset: 'thisWeek', ...getPresetRange('thisWeek') }))
  const { data: reportRes, isLoading: isReportLoading } = useSupplyUsageReport({
    fromDate: range.start,
    toDate: range.end,
  })

  const { data: roomsRes } = useRooms()

  const createMutation = useCreateSupplyItem()
  const updateMutation = useUpdateSupplyItem()
  const deleteMutation = useDeleteSupplyItem()
  const usageMutation = useLogSupplyUsage()

  const [selectedSupplyForUse, setSelectedSupplyForUse] = useState(null)
  const [selectedSupplyForAdd, setSelectedSupplyForAdd] = useState(null)
  const [formState, setFormState] = useState({ open: false, item: null })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [detailId, setDetailId] = useState(null)

  const supplies = useMemo(
    () =>
      extractList(suppliesRes, 'supplies', 'items').map((s) => ({
        ...s,
        id: getId(s),
        currentStock: Number(s.currentStock ?? 0),
        minimumLevel: Number(s.minimumLevel ?? 0),
      })),
    [suppliesRes],
  )
  const total = extractTotal(suppliesRes, supplies.length)

  const reportRows = useMemo(
    () =>
      extractList(reportRes, 'report', 'items', 'rows').map((r, idx) => {
        const ref = r.supplyItem || r.item || {}
        return {
          id: getId(ref) || r.supplyItemId || getId(r) || String(idx),
          supplyItemId: getId(ref) || r.supplyItemId || getId(r),
          name: ref.name || r.name || r.itemName || '—',
          unit: ref.unit || r.unit || '',
          totalUsed: Number(r.totalUsed ?? r.totalQuantity ?? r.quantityUsed ?? r.total ?? 0),
          entries: r.entries ?? r.count ?? r.usageCount ?? '—',
        }
      }),
    [reportRes],
  )
  const usedById = useMemo(
    () => Object.fromEntries(reportRows.map((r) => [String(r.supplyItemId), r.totalUsed])),
    [reportRows],
  )

  const roomOptions = useMemo(
    () =>
      extractList(roomsRes, 'rooms').map((r) => ({
        value: getId(r),
        label: `Room ${r.roomNumber || r.number}`,
      })),
    [roomsRes],
  )

  const categoryOptions = Array.from(new Set([...STOCK_CATEGORIES, ...supplies.map((s) => s.category)].filter(Boolean))).map(
    (c) => ({ value: c, label: c }),
  )

  const resetPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  // POST /supplies/usage
  const handleUse = async (supply, { quantity, roomId, notes }) => {
    try {
      await usageMutation.mutateAsync({
        supplyItemId: supply.id,
        quantityUsed: Number(quantity),
        usageDate: new Date().toISOString(),
        ...(roomId ? { roomId } : {}),
        ...(user?.id ? { usedBy: user.id } : {}),
        ...(notes ? { notes } : {}),
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  // No receipt endpoint for daily supplies: PATCH /supplies/:id with the new currentStock.
  const handleAdd = async (supply, { quantity }) => {
    try {
      await updateMutation.mutateAsync({
        id: supply.id,
        data: { currentStock: supply.currentStock + Number(quantity) },
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  // POST /supplies or PATCH /supplies/:id
  const handleSaveItem = async (values) => {
    try {
      if (formState.item) {
        await updateMutation.mutateAsync({
          id: formState.item.id,
          data: {
            name: values.name,
            category: values.category,
            unit: values.unit,
            currentStock: Number(values.currentStock),
            minimumLevel: Number(values.minimumLevel),
            isActive: Boolean(values.isActive),
          },
        })
      } else {
        await createMutation.mutateAsync({
          name: values.name,
          ...(values.sku ? { sku: values.sku } : {}),
          category: values.category,
          unit: values.unit,
          currentStock: Number(values.currentStock),
          minimumLevel: Number(values.minimumLevel),
        })
      }
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  // DELETE /supplies/:id
  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      setDeleteTarget(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            Daily Hotel Supplies
          </h1>
        </div>
        <CommonButton icon={Plus} onClick={() => setFormState({ open: true, item: null })}>
          Add Supply Item
        </CommonButton>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <CommonSearch value={search} onChange={resetPage(setSearch)} placeholder="Search by name or SKU…" className="sm:flex-1" />
        <CommonSelect
          className="sm:w-56"
          value={category}
          onChange={(e) => resetPage(setCategory)(e.target.value)}
          placeholder="All categories"
          options={categoryOptions}
          aria-label="Category"
        />
        <CommonSelect
          className="sm:w-48"
          value={lowStock}
          onChange={(e) => resetPage(setLowStock)(e.target.value)}
          options={STOCK_FILTERS}
          aria-label="Stock level"
        />
      </div>

      {/* Supplies Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl border border-border bg-surface-muted animate-pulse" />
          ))}
        </div>
      ) : supplies.length === 0 ? (
        <CommonEmptyState title="No supply items found" description="Add a supply item or adjust the filters." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {supplies.map((item) => {
            const isLow = item.currentStock <= item.minimumLevel
            const usedInRange = usedById[String(item.id)]
            return (
              <div
                key={item.id}
                className="bg-surface rounded-2xl border border-border p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-sm text-text-primary">{item.name}</h3>
                    <div className="flex items-center gap-1">
                      {item.isActive === false && <CommonBadge tone="neutral">Inactive</CommonBadge>}
                      {isLow ? (
                        <CommonBadge tone="error">Shortage / Low Stock</CommonBadge>
                      ) : (
                        <CommonBadge tone="success">Sufficient</CommonBadge>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-text-secondary mb-4">
                    Category: <strong className="text-text-primary">{item.category || '—'}</strong>
                    {item.sku && <span className="ml-2">· SKU {item.sku}</span>}
                  </div>

                  {/* Stock Stats Card */}
                  <div className="bg-surface-muted p-3.5 rounded-xl border border-border space-y-2 text-xs">
                    <div className="flex items-center justify-between text-error">
                      <span>- Used (selected range):</span>
                      <span className="font-semibold">
                        {usedInRange !== undefined ? `-${usedInRange} ${item.unit}` : '—'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-border flex items-center justify-between">
                      <span className="font-bold text-text-primary">Available Stock:</span>
                      <span className="text-base font-black text-primary">
                        {item.currentStock} {item.unit}
                      </span>
                    </div>

                    <div className="text-[10px] text-text-secondary pt-1">
                      Minimum Threshold Alert: {item.minimumLevel} {item.unit}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-border mt-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <CommonButton
                      variant="secondary"
                      size="sm"
                      fullWidth
                      icon={Minus}
                      className="text-error border-error/20 hover:bg-error-soft/30"
                      onClick={() => setSelectedSupplyForUse(item)}
                    >
                      Log Usage
                    </CommonButton>

                    <CommonButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      icon={Plus}
                      onClick={() => setSelectedSupplyForAdd(item)}
                    >
                      Receive Stock
                    </CommonButton>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <CommonButton size="sm" variant="outline" icon={Eye} onClick={() => setDetailId(item.id)}>
                      View
                    </CommonButton>
                    <CommonButton size="sm" variant="outline" icon={Pencil} onClick={() => setFormState({ open: true, item })}>
                      Edit
                    </CommonButton>
                    <CommonButton size="sm" variant="danger" icon={Trash2} onClick={() => setDeleteTarget(item)}>
                      Delete
                    </CommonButton>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {total > 0 && (
        <CommonPagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      )}

      {/* Usage Report */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
            <h2 className="text-sm font-bold text-text-primary">Supply Consumption Report</h2>
          </div>
          <CommonDateRangeFilter value={range} onChange={setRange} />
        </div>
        <CommonTable
          loading={isReportLoading}
          rows={reportRows}
          rowKey="id"
          emptyState={<CommonEmptyState compact title="No usage logged" description="No supplies were consumed in this period." />}
          columns={[
            { key: 'name', header: 'Supply Item', primary: true, render: (r) => <span className="font-semibold">{r.name}</span> },
            {
              key: 'totalUsed',
              header: 'Total Used',
              render: (r) => (
                <span className="font-semibold text-error">
                  {r.totalUsed} {r.unit}
                </span>
              ),
            },
            { key: 'entries', header: 'Usage Entries' },
          ]}
        />
      </div>

      <SupplyQuantityModal
        supply={selectedSupplyForUse}
        mode="use"
        roomOptions={roomOptions}
        loading={usageMutation.isPending}
        onClose={() => setSelectedSupplyForUse(null)}
        onConfirm={handleUse}
      />

      <SupplyQuantityModal
        supply={selectedSupplyForAdd}
        mode="add"
        loading={updateMutation.isPending}
        onClose={() => setSelectedSupplyForAdd(null)}
        onConfirm={handleAdd}
      />

      <SupplyItemFormModal
        open={formState.open}
        item={formState.item}
        loading={createMutation.isPending || updateMutation.isPending}
        onClose={() => setFormState({ open: false, item: null })}
        onSubmit={handleSaveItem}
      />

      <SupplyItemDetails supplyId={detailId} onClose={() => setDetailId(null)} />

      <CommonConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete supply item?"
        message={`"${deleteTarget?.name}" will be removed permanently.`}
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
