import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Send, RotateCcw, Plus, Eye, Pencil, Trash2, Sparkles } from 'lucide-react'
import { ROLES } from '../../utils/constants'
import { extractList, extractTotal, getId } from '../../utils/apiData'
import {
  useCreateLaundryBatch,
  useDeleteLaundryBatch,
  useLaundryBatches,
  useMarkLaundryFresh,
  useReturnLaundryBatch,
  useSendLaundryBatch,
  useUpdateLaundryBatch,
} from '../../hooks/laundry/useLaundryHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useAuth } from '../../context/AuthContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import { useUsers } from '../../hooks/users/useUsersHooks'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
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
  { value: 'dirty', label: 'Dirty' },
  { value: 'sent_for_laundry', label: 'Sent for Laundry' },
  { value: 'partially_returned', label: 'Partially Returned' },
  { value: 'returned', label: 'Returned' },
  { value: 'fresh', label: 'Fresh' },
]

export default function LaundryPage() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [activeType, setActiveType] = useState('')
  const [activeStatus, setActiveStatus] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [roomFilter, setRoomFilter] = useState('')
  const { user } = useAuth()
  const isManager = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  // GET /laundry?page&limit&status&itemType&assignedTo&roomId
  const listParams = {
    page,
    limit: pageSize,
    itemType: activeType,
    status: activeStatus,
    assignedTo: isManager ? assigneeFilter : '',
    roomId: roomFilter,
  }
  const navigate = useNavigate()
  const { data: laundryRes, isLoading } = useLaundryBatches(listParams)
  const { data: roomsRes } = useRooms()
  const { data: hkUsersRes } = useUsers(
    { role: ROLES.HK },
    { enabled: isManager },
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
  const [selectedBatchId, setSelectedBatchId] = useState('')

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

  const openDetails = (b) => navigate(`/laundry/${b.id}`)

  const renderRowMenu = (b) => (
    <div className="flex justify-end">
      <CommonActionMenu
        label="Laundry batch actions"
        items={[
          { label: 'View details', icon: Eye, onClick: () => openDetails(b) },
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
          {can(user, MODULES.LAUNDRY, ACTIONS.CREATE) && (
            <CommonButton
              variant="secondary"
              icon={Plus}
              className="text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200"
              onClick={() => setShowCollectModal(true)}
            >
              Collect Dirty
            </CommonButton>
          )}
          {can(user, MODULES.LAUNDRY, ACTIONS.UPDATE) && (
            <>
              <CommonButton variant="primary" icon={Send} onClick={() => openDispatch()}>
                Send for Laundry
              </CommonButton>
              <CommonButton variant="success" icon={RotateCcw} onClick={() => openReturn()}>
                Receive Return
              </CommonButton>
            </>
          )}
        </div>
      </div>

      {/* Item type filter + room / assignee */}
      <div className="flex flex-col gap-2 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-2 overflow-x-auto">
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
        <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
          <CommonSelect
            aria-label="Filter by room"
            value={roomFilter}
            onChange={(e) => {
              setRoomFilter(e.target.value)
              setPage(1)
            }}
            placeholder="All rooms"
            options={[...rooms]
              .sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }))
              .map((r) => ({ value: r.id, label: `Room ${r.number}` }))}
            className="lg:w-36"
          />
          {isManager && (
            <CommonSelect
              aria-label="Filter by assignee"
              value={assigneeFilter}
              onChange={(e) => {
                setAssigneeFilter(e.target.value)
                setPage(1)
              }}
              placeholder="All staff"
              options={staff.map((u) => ({ value: u.id, label: `${u.name}${u.employeeId ? ` · ${u.employeeId}` : ''}` }))}
              className="lg:w-44"
            />
          )}
        </div>
      </div>

      {/* Laundry Batches Table */}
      <div className="space-y-3">
        <div className="pb-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
                className={`px-3 py-1 rounded-full border text-xs font-medium whitespace-nowrap transition-colors ${
                  activeStatus === s.value
                    ? 'border-primary/30 bg-primary-soft text-primary font-semibold'
                    : 'border-border bg-surface text-text-secondary hover:bg-surface-muted hover:text-text-primary'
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
          onRowClick={openDetails}
        />
      </div>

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
