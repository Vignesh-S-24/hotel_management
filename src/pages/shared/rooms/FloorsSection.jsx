import { useMemo, useState } from 'react'
import { Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { useAuth } from '../../../context/AuthContext'
import { useRooms } from '../../../hooks/rooms/useRoomsHooks'
import { ROOM_STATUS } from '../../../utils/constants'
import { ACTIONS, can, MODULES } from '../../../utils/permissions'
import CommonActionMenu from '../../../components/common/CommonActionMenu'
import CommonButton from '../../../components/common/CommonButton'
import CommonConfirmDialog from '../../../components/common/CommonConfirmDialog'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import CommonTable from '../../../components/common/CommonTable'
import AddFloorModal from './AddFloorModal'
import RenamePropertyModal from './RenamePropertyModal'

/**
 * `floors` is the useFloorNames() result, owned by the page so every tab shows the same names.
 * `addOpen` is controlled by the page, which renders the Add button.
 */
export default function FloorsSection({ floors: floorState, addOpen, onCloseAdd }) {
  const { user } = useAuth()
  const [renameFloorNo, setRenameFloorNo] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const { floorNames, floorNumbers, addedFloors, getFloorLabel, addFloor, removeFloor, renameFloor, resetFloorName } =
    floorState
  const { data: roomsRes, isLoading, isError, refetch } = useRooms({ limit: 100 })

  const canUpdate = can(user, MODULES.ROOMS, ACTIONS.UPDATE)
  const canDelete = can(user, MODULES.ROOMS, ACTIONS.DELETE)

  const rows = useMemo(() => {
    const raw = roomsRes?.data?.rooms || roomsRes?.data || roomsRes
    const floors = new Map(floorNumbers.map((floor) => [floor, { floor, roomNumbers: [], total: 0, availableNow: 0 }]))
    ;(Array.isArray(raw) ? raw : []).forEach((room) => {
      if (room.floor === undefined || room.floor === null) return
      const floor = Number(room.floor)
      if (!floors.has(floor)) floors.set(floor, { floor, roomNumbers: [], total: 0, availableNow: 0 })
      const row = floors.get(floor)
      row.total += 1
      row.roomNumbers.push(String(room.roomNumber))
      if (room.status === ROOM_STATUS.AVAILABLE || room.status === ROOM_STATUS.READY) row.availableNow += 1
    })
    return Array.from(floors.values())
      .map((row) => ({
        ...row,
        roomNumbers: row.roomNumbers.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join(', '),
      }))
      .sort((a, b) => a.floor - b.floor)
  }, [roomsRes, floorNumbers])

  const handleRename = ({ targetFloor, propertyName }) => {
    renameFloor(targetFloor, propertyName)
    toast.success(`Updated to "${propertyName.trim()}"`)
  }

  const handleAdd = ({ floor, name }) => {
    addFloor(floor, name)
    toast.success(`"${name || `Floor ${floor}`}" added`)
  }

  const handleRemove = () => {
    toast.success(`"${getFloorLabel(removeTarget)}" deleted`)
    removeFloor(removeTarget)
    setRemoveTarget(null)
  }

  const handleReset = (floor) => {
    resetFloorName(floor)
    toast.success(`Name reset to "Floor ${floor}"`)
  }

  const columns = [
    {
      key: 'name',
      header: 'Property / floor name',
      primary: true,
      render: (row) => <span className="font-semibold">{getFloorLabel(row.floor)}</span>,
    },
    { key: 'floor', header: 'Floor no.', className: 'tabular-nums' },
    {
      key: 'roomNumbers',
      header: 'Rooms',
      render: (row) => (
        <span className="block max-w-xs truncate text-text-secondary" title={row.roomNumbers}>
          {row.roomNumbers || '—'}
        </span>
      ),
    },
    { key: 'total', header: 'Total rooms', className: 'tabular-nums' },
    { key: 'availableNow', header: 'Available now', className: 'tabular-nums' },
    ...(canUpdate || canDelete
      ? [
          {
            key: 'actions',
            header: 'Actions',
            className: 'text-right',
            render: (row) => (
              <div className="flex justify-end">
                <CommonActionMenu
                  label={`Actions for ${getFloorLabel(row.floor)}`}
                  items={[
                    {
                      label: 'Rename',
                      icon: Pencil,
                      hidden: !canUpdate,
                      onClick: () => setRenameFloorNo(String(row.floor)),
                    },
                    {
                      label: 'Reset name',
                      icon: RotateCcw,
                      hidden: !canUpdate || !floorNames[String(row.floor)],
                      onClick: () => handleReset(row.floor),
                    },
                    {
                      label: 'Delete floor',
                      icon: Trash2,
                      tone: 'danger',
                      divider: true,
                      // Only floors added here, and only while no room uses them.
                      hidden: !canDelete || !addedFloors.includes(row.floor) || row.total > 0,
                      onClick: () => setRemoveTarget(row.floor),
                    },
                  ]}
                />
              </div>
            ),
          },
        ]
      : []),
  ]

  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
        <h2 className="text-sm font-bold text-text-primary">Floors & property</h2>
      </div>

      {isError ? (
        <CommonEmptyState
          variant="error"
          title="Couldn't load floors"
          description="Check your connection and try again."
          action={<CommonButton onClick={() => refetch()}>Retry</CommonButton>}
        />
      ) : (
        <CommonTable loading={isLoading} rowKey="floor" rows={rows} columns={columns} />
      )}

      <AddFloorModal
        open={addOpen}
        onClose={onCloseAdd}
        existingFloors={rows.map((row) => row.floor)}
        onSubmitFloor={handleAdd}
      />

      <CommonConfirmDialog
        open={removeTarget !== null}
        title="Delete floor"
        message={`Are you sure you want to delete "${removeTarget === null ? '' : getFloorLabel(removeTarget)}"?`}
        confirmLabel="Delete"
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />

      <RenamePropertyModal
        open={renameFloorNo !== null}
        onClose={() => setRenameFloorNo(null)}
        initialFloor={renameFloorNo}
        floors={rows.map((row) => String(row.floor))}
        propertyNames={floorNames}
        onSubmit={handleRename}
      />
    </section>
  )
}
