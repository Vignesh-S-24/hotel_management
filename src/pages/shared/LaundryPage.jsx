import { useMemo, useState } from 'react'
import { Send, RotateCcw, Plus, Eye, Pencil, Trash2, Sparkles } from 'lucide-react'
import { ROLES } from '../../utils/constants'
import { extractItem, extractList, extractTotal, getId } from '../../utils/apiData'
import { formatDateTime } from '../../utils/formatDate'
import {
  useCreateLaundryBatch,
  useDeleteLaundryBatch,
  useLaundryBatch,
  useLaundryBatches,
  useMarkLaundryFresh,
  useReturnLaundryBatch,
  useSendLaundryBatch,
  useUpdateLaundryBatch,
} from '../../hooks/laundry/useLaundryHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useAuth } from '../../context/AuthContext'
import { useUsers } from '../../hooks/users/useUsersHooks'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import CommonInput from '../../components/common/CommonInput'
import DetailList from '../../components/shared/DetailList'
import CollectLaundryModal from './laundry/CollectLaundryModal'
import DispatchLaundryModal from './laundry/DispatchLaundryModal'
import ReturnLaundryModal from './laundry/ReturnLaundryModal'
import EditLaundryBatchModal from './laundry/EditLaundryBatchModal'
import {
  LAUNDRY_ITEM_TYPES,
  canMarkFresh,
  canReturn,
  canSend,
  itemTypeLabel,
  normalizeBatch,
  statusLabel,
  statusTone,
} from './laundry/laundryUtils'

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'collected', label: 'Collected' },
  { value: 'sent', label: 'Sent' },
  { value: 'partially_returned', label: 'Partially Returned' },
  { value: 'returned', label: 'Returned' },
  { value: 'fresh', label: 'Fresh' },
]

export default function LaundryPage() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [activeType, setActiveType] = useState('')
  const [activeStatus, setActiveStatus] = useState('')

  const listParams = {
    page,
    limit: pageSize,
    ...(activeType ? { itemType: activeType } : {}),
    ...(activeStatus ? { status: activeStatus } : {}),
  }
  const { user } = useAuth()
  const { data: laundryRes, isLoading } = useLaundryBatches(listParams)
  const { data: roomsRes } = useRooms()
  const { data: hkUsersRes } = useUsers(
    { role: ROLES.HK },
    { enabled: user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR },
  )

  const createMutation = useCreateLaundryBatch()
  const updateMutation = useUpdateLaundryBatch()
  const deleteMutation = useDeleteLaundryBatch()
  const sendMutation = useSendLaundryBatch()
  const returnMutation = useReturnLaundryBatch()
  const freshMutation = useMarkLaundryFresh()

  const batches = useMemo(
    () => extractList(laundryRes, 'batches', 'laundry', 'laundryBatches').map(normalizeBatch),
    [laundryRes],
  )
  const totalBatches = extractTotal(laundryRes, batches.length)

  const rooms = useMemo(
    () =>
      extractList(roomsRes, 'rooms').map((r) => ({
        ...r,
        id: getId(r),
        number: r.roomNumber || r.number,
      })),
    [roomsRes],
  )

  const staff = useMemo(
    () => extractList(hkUsersRes, 'users').map((u) => ({ ...u, id: getId(u), name: u.name || u.email })),
    [hkUsersRes],
  )

  // Modals
  const [showCollectModal, setShowCollectModal] = useState(false)
  const [showDispatchModal, setShowDispatchModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [editBatch, setEditBatch] = useState(null)
  const [deleteBatch, setDeleteBatch] = useState(null)
  const [freshBatch, setFreshBatch] = useState(null)
  const [freshNote, setFreshNote] = useState('')
  const [detailId, setDetailId] = useState(null)
  const [selectedBatchId, setSelectedBatchId] = useState('')

  const { data: detailRes, isLoading: isDetailLoading } = useLaundryBatch(detailId)
  const detail = useMemo(() => {
    const raw = extractItem(detailRes, 'batch', 'laundry', 'laundryBatch')
    return raw && getId(raw) ? normalizeBatch(raw) : null
  }, [detailRes])

  const sendableBatches = batches.filter(canSend)
  const returnableBatches = batches.filter(canReturn)

  const handleCollect = async (data) => {
    try {
      await createMutation.mutateAsync({
        itemType: data.itemType,
        totalQuantity: Number(data.totalQuantity),
        ...(data.roomId ? { roomId: data.roomId } : {}),
        ...(data.assignedTo ? { assignedTo: data.assignedTo } : {}),
        ...(data.vendorName ? { vendorName: data.vendorName } : {}),
        ...(data.notes ? { notes: data.notes } : {}),
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleDispatch = async (data) => {
    try {
      await sendMutation.mutateAsync({
        id: data.batchId,
        data: {
          sentQuantity: Number(data.sentQuantity),
          vendorName: data.vendorName,
          ...(data.note ? { note: data.note } : {}),
        },
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleReturn = async (data) => {
    try {
      await returnMutation.mutateAsync({
        id: data.batchId,
        data: {
          returnedQuantity: Number(data.returnedQuantity),
          damagedQuantity: Number(data.damagedQuantity || 0),
          ...(data.note ? { note: data.note } : {}),
        },
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleUpdate = async (data) => {
    if (!editBatch) return false
    try {
      await updateMutation.mutateAsync({
        id: editBatch.id,
        data: {
          ...(data.assignedTo ? { assignedTo: data.assignedTo } : {}),
          vendorName: data.vendorName,
          notes: data.notes,
        },
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleDelete = async () => {
    if (!deleteBatch) return
    try {
      await deleteMutation.mutateAsync(deleteBatch.id)
      if (detailId === deleteBatch.id) setDetailId(null)
      setDeleteBatch(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleMarkFresh = async () => {
    if (!freshBatch) return
    try {
      await freshMutation.mutateAsync({ id: freshBatch.id, data: freshNote ? { note: freshNote } : {} })
      setFreshBatch(null)
      setFreshNote('')
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const openDispatch = (id = '') => {
    setSelectedBatchId(id)
    setShowDispatchModal(true)
  }

  const openReturn = (id = '') => {
    setSelectedBatchId(id)
    setShowReturnModal(true)
  }

  const renderActions = (b) => (
    <div className="flex items-center justify-end gap-1.5 flex-wrap">
      <CommonButton size="sm" variant="secondary" onClick={() => setDetailId(b.id)} aria-label="View details">
        <Eye className="w-3.5 h-3.5" />
      </CommonButton>
      {canSend(b) && (
        <CommonButton size="sm" variant="soft" onClick={() => openDispatch(b.id)}>
          Send
        </CommonButton>
      )}
      {canReturn(b) && (
        <CommonButton size="sm" variant="success" onClick={() => openReturn(b.id)}>
          Return
        </CommonButton>
      )}
      {canMarkFresh(b) && (
        <CommonButton size="sm" variant="success" icon={Sparkles} onClick={() => setFreshBatch(b)}>
          Mark Fresh
        </CommonButton>
      )}
      <CommonButton size="sm" variant="ghost" onClick={() => setEditBatch(b)} aria-label="Edit batch">
        <Pencil className="w-3.5 h-3.5" />
      </CommonButton>
      <CommonButton size="sm" variant="ghost" onClick={() => setDeleteBatch(b)} aria-label="Delete batch">
        <Trash2 className="w-3.5 h-3.5 text-error" />
      </CommonButton>
    </div>
  )

  const renderRowMenu = (b) => (
    <div className="flex justify-end">
      <CommonActionMenu
        label="Laundry batch actions"
        items={[
          { label: 'View details', icon: Eye, onClick: () => setDetailId(b.id) },
          { label: 'Send for laundry', icon: Send, hidden: !canSend(b), onClick: () => openDispatch(b.id) },
          { label: 'Receive return', icon: RotateCcw, tone: 'success', hidden: !canReturn(b), onClick: () => openReturn(b.id) },
          { label: 'Mark fresh', icon: Sparkles, tone: 'success', hidden: !canMarkFresh(b), onClick: () => setFreshBatch(b) },
          { label: 'Edit batch', icon: Pencil, divider: true, onClick: () => setEditBatch(b) },
          { label: 'Delete batch', icon: Trash2, tone: 'danger', onClick: () => setDeleteBatch(b) },
        ]}
      />
    </div>
  )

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
          <CommonButton variant="primary" icon={Send} onClick={() => openDispatch()}>
            Send for Laundry
          </CommonButton>
          <CommonButton variant="success" icon={RotateCcw} onClick={() => openReturn()}>
            Receive Return
          </CommonButton>
        </div>
      </div>

      {/* Item type filter */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-border pb-3">
        {[{ value: '', label: 'All' }, ...LAUNDRY_ITEM_TYPES].map((t) => (
          <button
            key={t.value || 'all'}
            onClick={() => {
              setActiveType(t.value)
              setPage(1)
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              activeType === t.value
                ? 'bg-primary text-white'
                : 'bg-surface border border-border text-text-muted hover:text-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Laundry Batches Table */}
      <div className="space-y-3">
        <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
            <h2 className="text-sm font-bold text-text-primary">Laundry batches</h2>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.value || 'all'}
                onClick={() => {
                  setActiveStatus(s.value)
                  setPage(1)
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                  activeStatus === s.value
                    ? 'bg-primary-soft text-primary'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <CommonTable
          loading={isLoading}
          pagination={{
            page,
            pageSize,
            total: totalBatches,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size)
              setPage(1)
            },
          }}
          columns={[
            {
              key: 'itemType',
              header: 'Item',
              primary: true,
              render: (b) => (
                <div>
                  <span className="font-bold text-text-primary">{itemTypeLabel(b.itemType)}</span>
                  <span className="block text-[11px] text-text-secondary">
                    {b.roomNumber ? `Room ${b.roomNumber}` : 'General'} · {b.assignedToName}
                  </span>
                </div>
              ),
            },
            {
              key: 'totalQuantity',
              header: 'Collected',
              render: (b) => (
                <span className="font-bold text-amber-600 bg-amber-500/10 px-2 py-1 rounded">{b.totalQuantity} pcs</span>
              ),
            },
            {
              key: 'sentQuantity',
              header: 'Sent for Wash',
              render: (b) => (
                <span className="font-bold text-blue-600 bg-blue-500/10 px-2 py-1 rounded">{b.sentQuantity} pcs</span>
              ),
            },
            {
              key: 'returnedQuantity',
              header: 'Returned',
              render: (b) => (
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded">
                    {b.returnedQuantity} pcs
                  </span>
                  {b.damagedQuantity > 0 && <CommonBadge tone="error">Damaged: {b.damagedQuantity}</CommonBadge>}
                </div>
              ),
            },
            {
              key: 'vendorName',
              header: 'Vendor',
              render: (b) => <span className="text-[11px] text-text-secondary">{b.vendorName || '—'}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (b) => (
                <CommonBadge tone={statusTone(b.status)} dot>
                  {statusLabel(b.status)}
                </CommonBadge>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              className: 'text-right',
              render: renderRowMenu,
            },
          ]}
          rows={batches}
          rowKey="id"
        />
      </div>

      {/* Batch detail drawer — GET /laundry/{id} */}
      <CommonDrawer
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title={detail ? `${itemTypeLabel(detail.itemType)} batch` : 'Laundry batch'}
        description={detail ? `#${detail.id}` : undefined}
        width="sm:max-w-lg"
        footer={
          <CommonButton variant="secondary" onClick={() => setDetailId(null)}>
            Close
          </CommonButton>
        }
      >
        {isDetailLoading || !detail ? (
          <p className="text-sm text-text-secondary">Loading batch…</p>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <CommonBadge tone={statusTone(detail.status)} dot>
                {statusLabel(detail.status)}
              </CommonBadge>
            </div>
            <DetailList
              items={[
                ['Item type', itemTypeLabel(detail.itemType)],
                ['Room', detail.roomNumber ? `Room ${detail.roomNumber}` : '—'],
                ['Collected', `${detail.totalQuantity} pcs`],
                ['Sent', `${detail.sentQuantity} pcs`],
                ['Returned', `${detail.returnedQuantity} pcs`],
                ['Damaged', `${detail.damagedQuantity} pcs`],
                ['Assigned to', detail.assignedToName],
                ['Vendor', detail.vendorName || '—'],
                ['Created', detail.createdAt ? formatDateTime(detail.createdAt) : '—'],
                ['Updated', detail.updatedAt ? formatDateTime(detail.updatedAt) : '—'],
                detail.notes ? ['Notes', detail.notes] : null,
              ]}
            />
            {Array.isArray(detail.history) && detail.history.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2">Activity</h4>
                <div className="space-y-2 border-l-2 border-primary/30 pl-3 ml-1.5">
                  {detail.history.map((h, idx) => (
                    <div key={getId(h) || idx} className="space-y-0.5">
                      <div className="font-bold text-text-primary flex items-center justify-between gap-2">
                        <span>{statusLabel(h.status || h.action)}</span>
                        <span className="text-[10px] text-text-secondary font-normal">
                          {h.at || h.createdAt || h.timestamp ? formatDateTime(h.at || h.createdAt || h.timestamp) : ''}
                        </span>
                      </div>
                      {(h.note || h.notes) && <p className="text-[11px] text-text-secondary">{h.note || h.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="pt-2 border-t border-border">{renderActions(detail)}</div>
          </div>
        )}
      </CommonDrawer>

      <CollectLaundryModal
        open={showCollectModal}
        onClose={() => setShowCollectModal(false)}
        rooms={rooms}
        staff={staff}
        onCollect={handleCollect}
      />

      <DispatchLaundryModal
        open={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        batches={sendableBatches}
        defaultBatchId={selectedBatchId}
        onDispatch={handleDispatch}
      />

      <ReturnLaundryModal
        open={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        batches={returnableBatches}
        defaultBatchId={selectedBatchId}
        onReturn={handleReturn}
      />

      <EditLaundryBatchModal
        open={Boolean(editBatch)}
        onClose={() => setEditBatch(null)}
        batch={editBatch}
        staff={staff}
        onSave={handleUpdate}
      />

      <CommonConfirmDialog
        open={Boolean(freshBatch)}
        title="Mark batch as fresh?"
        message={freshBatch ? `${itemTypeLabel(freshBatch.itemType)} · ${freshBatch.returnedQuantity} pcs returned. Fresh items go back into usable stock.` : ''}
        confirmLabel="Mark Fresh"
        tone="primary"
        loading={freshMutation.isPending}
        onConfirm={handleMarkFresh}
        onCancel={() => {
          setFreshBatch(null)
          setFreshNote('')
        }}
      >
        <CommonInput label="Note" value={freshNote} onChange={(e) => setFreshNote(e.target.value)} placeholder="Optional" />
      </CommonConfirmDialog>

      <CommonConfirmDialog
        open={Boolean(deleteBatch)}
        title="Delete laundry batch?"
        message={deleteBatch ? `${itemTypeLabel(deleteBatch.itemType)} · ${deleteBatch.totalQuantity} pcs. This cannot be undone.` : ''}
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteBatch(null)}
      />
    </div>
  )
}
