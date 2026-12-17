import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import {
  useCreateRoomType,
  useDeleteRoomType,
  useRooms,
  useRoomTypes,
  useUpdateRoomType,
} from '../../../hooks/rooms/useRoomsHooks'
import { ROLES, ROOM_STATUS } from '../../../utils/constants'
import { ACTIONS, can, MODULES } from '../../../utils/permissions'
import CommonActionMenu from '../../../components/common/CommonActionMenu'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonConfirmDialog from '../../../components/common/CommonConfirmDialog'
import CommonTable from '../../../components/common/CommonTable'
import AddRoomTypeModal from './AddRoomTypeModal'

const listOf = (res, key) => {
  const raw = res?.data?.[key] || res?.data || res
  return Array.isArray(raw) ? raw : []
}

/** `addOpen` is controlled by the page, which renders the Add button. */
export default function RoomTypesSection({ getFloorLabel, addOpen, onCloseAdd }) {
  const { user } = useAuth()
  const [formState, setFormState] = useState({ open: false, roomType: null })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: roomTypesRes, isLoading: isTypesLoading } = useRoomTypes({ limit: 100 })
  // Unfiltered, so the counts don't change with the room board filters.
  const { data: roomsRes, isLoading: isRoomsLoading } = useRooms({ limit: 100 })
  const createMutation = useCreateRoomType()
  const updateMutation = useUpdateRoomType()
  const deleteMutation = useDeleteRoomType()

  const canUpdate = can(user, MODULES.ROOMS, ACTIONS.UPDATE)
  const canDelete = can(user, MODULES.ROOMS, ACTIONS.DELETE)

  const rows = useMemo(() => {
    const stats = new Map()
    listOf(roomsRes, 'rooms').forEach((room) => {
      const entry = stats.get(room.roomType) ?? { total: 0, availableNow: 0, floors: new Set() }
      entry.total += 1
      if (room.status === ROOM_STATUS.AVAILABLE || room.status === ROOM_STATUS.READY) entry.availableNow += 1
      entry.floors.add(room.floor)
      stats.set(room.roomType, entry)
    })

    const merged = listOf(roomTypesRes, 'roomTypes').map((type) => {
      const entry = stats.get(type.name)
      return {
        ...type,
        label: type.label || type.name,
        total: entry?.total ?? 0,
        availableNow: entry?.availableNow ?? 0,
        floors: entry ? Array.from(entry.floors).sort((a, b) => a - b) : [],
      }
    })

    // Housekeepers only receive their assigned rooms, so a zero here wouldn't mean the type has no rooms.
    const visible = user?.role === ROLES.HK ? merged.filter((type) => type.total > 0) : merged
    return visible.sort((a, b) => a.label.localeCompare(b.label))
  }, [roomTypesRes, roomsRes, user?.role])

  const editing = addOpen ? null : formState.roomType
  const closeForm = () => {
    setFormState({ open: false, roomType: null })
    onCloseAdd()
  }

  const handleSubmit = async (data) => {
    const label = data.name.trim()
    const description = data.description?.trim()
    try {
      if (editing) {
        // `name` is the slug stored on rooms, so editing only changes the display label.
        await updateMutation.mutateAsync({
          id: editing._id,
          data: { label, description: description || null, isActive: data.isActive === 'true' },
        })
      } else {
        // The API slugifies `name` ("VIP Suite" -> "vip_suite"); `label` keeps the typed text.
        await createMutation.mutateAsync({
          name: label,
          label,
          ...(description ? { description } : {}),
          isActive: true,
        })
      }
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(deleteTarget._id)
      setDeleteTarget(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const columns = [
    {
      key: 'label',
      header: 'Room type',
      primary: true,
      render: (row) => (
        <span className="inline-flex items-center gap-2">
          <span className="font-semibold">{row.label}</span>
          {row.isDefault && <CommonBadge>Default</CommonBadge>}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => <span className="text-text-secondary">{row.description || '—'}</span>,
    },
    {
      key: 'floors',
      header: 'Floors',
      render: (row) => row.floors.map(getFloorLabel).join(', ') || '—',
    },
    { key: 'total', header: 'Total rooms', className: 'tabular-nums' },
    { key: 'availableNow', header: 'Available now', className: 'tabular-nums' },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => (
        <CommonBadge dot tone={row.isActive === false ? 'neutral' : 'success'}>
          {row.isActive === false ? 'Inactive' : 'Active'}
        </CommonBadge>
      ),
    },
    ...(canUpdate || canDelete
      ? [
          {
            key: 'actions',
            header: 'Actions',
            className: 'text-right',
            render: (row) => (
              <div className="flex justify-end">
                <CommonActionMenu
                  label={`Actions for ${row.label}`}
                  items={[
                    {
                      label: 'Edit room type',
                      icon: Pencil,
                      hidden: !canUpdate,
                      onClick: () => setFormState({ open: true, roomType: row }),
                    },
                    {
                      label: 'Delete room type',
                      icon: Trash2,
                      tone: 'danger',
                      divider: true,
                      hidden: !canDelete,
                      onClick: () => setDeleteTarget(row),
                    },
                  ]}
                />
              </div>
            ),
          },
        ]
      : []),
  ]

  const roomsInUse = deleteTarget?.total ?? 0

  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
        <h2 className="text-sm font-bold text-text-primary">Availability by room type</h2>
      </div>

      <CommonTable loading={isTypesLoading || isRoomsLoading} rowKey="_id" rows={rows} columns={columns} />

      <AddRoomTypeModal
        open={addOpen || formState.open}
        roomType={editing}
        onClose={closeForm}
        loading={createMutation.isPending || updateMutation.isPending}
        onSubmitRoomType={handleSubmit}
      />

      <CommonConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete room type"
        message={
          roomsInUse > 0
            ? `"${deleteTarget?.label}" is used by ${roomsInUse} room${roomsInUse === 1 ? '' : 's'}. Move them to another type before deleting it.`
            : `Are you sure you want to delete "${deleteTarget?.label}"? This action cannot be undone.`
        }
        confirmLabel="Delete"
        confirmDisabled={roomsInUse > 0}
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  )
}
