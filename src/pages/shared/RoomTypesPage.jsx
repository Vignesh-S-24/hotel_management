import { useMemo, useState } from 'react'
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/AuthContext'
import {
  useCreateRoomType,
  useDeleteRoomType,
  useRoomTypes,
  useUpdateRoomType,
} from '../../hooks/rooms/useRoomsHooks'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonButton from '../../components/common/CommonButton'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import CommonInput from '../../components/common/CommonInput'
import CommonModal from '../../components/common/CommonModal'
import CommonSearch from '../../components/common/CommonSearch'
import CommonTable from '../../components/common/CommonTable'

export default function RoomTypesPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [modalState, setModalState] = useState({ open: false, item: null })
  const [formData, setFormData] = useState({ name: '', description: '' })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: roomTypesRes, isLoading } = useRoomTypes({ limit: 100 })
  const createMutation = useCreateRoomType()
  const updateMutation = useUpdateRoomType()
  const deleteMutation = useDeleteRoomType()

  const roomTypes = useMemo(() => {
    const raw = roomTypesRes?.data?.roomTypes || roomTypesRes?.data || roomTypesRes || []
    return Array.isArray(raw) ? raw : []
  }, [roomTypesRes])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return roomTypes
    return roomTypes.filter(
      (t) =>
        (t.name || '').toLowerCase().includes(q) ||
        (t.label || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q),
    )
  }, [roomTypes, search])

  const openCreate = () => {
    setFormData({ name: '', description: '' })
    setModalState({ open: true, item: null })
  }

  const openEdit = (item) => {
    setFormData({ name: item.label || item.name || '', description: item.description || '' })
    setModalState({ open: true, item })
  }

  const closeModal = () => setModalState({ open: false, item: null })

  const handleSubmit = async (e) => {
    e.preventDefault()
    const name = formData.name.trim()
    if (!name) {
      toast.error('Room type name is required')
      return
    }
    const payload = { label: name, description: formData.description.trim() }
    try {
      if (modalState.item) {
        // `name` is the slug stored on rooms, so editing only changes the display label.
        await updateMutation.mutateAsync({ id: modalState.item._id || modalState.item.id, data: payload })
      } else {
        await createMutation.mutateAsync({ name, ...payload, isActive: true })
      }
      closeModal()
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget._id || deleteTarget.id)
      toast.success(`Room type "${deleteTarget.label || deleteTarget.name}" deleted`)
      setDeleteTarget(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const canCreate = can(user, MODULES.ROOMS, ACTIONS.CREATE)
  const canUpdate = can(user, MODULES.ROOMS, ACTIONS.UPDATE)
  const canDelete = can(user, MODULES.ROOMS, ACTIONS.DELETE)

  const columns = [
    {
      key: 'name',
      header: 'Room Type',
      render: (row) => <span className="font-semibold text-text-primary">{row.label || row.name}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => (
        <span className="text-sm text-text-secondary">{row.description || '—'}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row) => (
        <span className="text-xs text-text-secondary">
          {row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'}
        </span>
      ),
    },
    ...(canUpdate || canDelete
      ? [
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row) => (
              <CommonActionMenu
                items={[
                  {
                    label: 'Edit',
                    icon: Pencil,
                    hidden: !canUpdate,
                    onClick: () => openEdit(row),
                  },
                  {
                    label: 'Delete',
                    icon: Trash2,
                    tone: 'danger',
                    divider: true,
                    hidden: !canDelete,
                    onClick: () => setDeleteTarget(row),
                  },
                ]}
              />
            ),
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-text-primary">Room Types</h1>
          <p className="text-sm text-text-secondary">Manage room categories across the property.</p>
        </div>
        {canCreate && (
          <CommonButton icon={Plus} onClick={openCreate}>
            Add Room Type
          </CommonButton>
        )}
      </div>

      <div className="flex items-center gap-3">
        <CommonSearch
          value={search}
          onChange={setSearch}
          placeholder="Search room types…"
          className="sm:w-72"
        />
      </div>

      {!isLoading && filtered.length === 0 ? (
        <CommonEmptyState
          icon={Layers}
          title="No room types found"
          description={search ? 'Try adjusting your search query.' : 'Create your first room type to get started.'}
        />
      ) : (
        <CommonTable
          columns={columns}
          rows={filtered}
          loading={isLoading}
          rowKey="_id"
        />
      )}

      <CommonModal
        open={modalState.open}
        onClose={closeModal}
        title={modalState.item ? 'Edit Room Type' : 'Add Room Type'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <CommonInput
            label="Room type name"
            required
            maxLength={60}
            placeholder="e.g. Presidential Suite"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
          />
          <CommonInput
            label="Description"
            multiline
            rows={3}
            maxLength={500}
            placeholder="Optional amenities or notes..."
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <CommonButton type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {modalState.item ? 'Save Changes' : 'Create Room Type'}
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      <CommonConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Room Type"
        message={`Are you sure you want to delete "${deleteTarget?.label || deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        tone="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
