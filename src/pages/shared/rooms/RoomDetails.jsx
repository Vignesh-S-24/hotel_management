import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonInput from '../../../components/common/CommonInput'
import { Skeleton } from '../../../components/common/CommonLoader'
import CommonModal from '../../../components/common/CommonModal'
import { useAuth } from '../../../context/AuthContext'
import {
  useDeleteRoom,
  useRoom,
  useRoomHistory,
  useUpdateRoom,
} from '../../../hooks/rooms/useRoomsHooks'
import { CLEANING_TYPE_LABELS, ROLES } from '../../../utils/constants'
import { formatStatusLabel } from '../../../utils/formatStatus'
import RoomActivityHistory, { RoomActivityHistorySkeleton } from './RoomActivityHistory'

export default function RoomDetails({ room, hkStaffList = [], onClose }) {
  const { user } = useAuth()
  const roomId = room?._id || room?.id
  const { data: roomRes, isLoading: isRoomLoading } = useRoom(roomId)
  const { data: historyRes, isLoading: isHistoryLoading } = useRoomHistory(roomId)
  const updateRoomMutation = useUpdateRoom()
  const deleteRoomMutation = useDeleteRoom()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editForm, setEditForm] = useState({ roomNumber: '', floor: '', roomType: '' })

  const detail = roomRes?.data || room
  if (!detail) return null

  const roomNumber = detail.roomNumber || detail.number
  const roomType = detail.roomType || detail.type
  const assignedId = detail.assignedHousekeeper?._id || detail.assignedHousekeeper || detail.assignedHkId
  const assignedStaff = hkStaffList.find(
    (u) => (u._id || u.id) === assignedId || u.staffId === assignedId,
  )
  const isOwnerOrSupervisor = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  const openEdit = () => {
    setEditForm({
      roomNumber: roomNumber || '',
      floor: String(detail.floor ?? ''),
      roomType: roomType || '',
    })
    setEditOpen(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    try {
      await updateRoomMutation.mutateAsync({
        id: roomId,
        data: {
          roomNumber: editForm.roomNumber.trim(),
          floor: Number(editForm.floor),
          roomType: editForm.roomType.trim(),
        },
      })
      setEditOpen(false)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleDelete = async () => {
    try {
      await deleteRoomMutation.mutateAsync(roomId)
      setDeleteOpen(false)
      onClose()
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <>
      <CommonDrawer
        open={Boolean(room)}
        onClose={onClose}
        title={`Room ${roomNumber} — Details & History`}
        description={`${roomType} · Floor ${detail.floor}`}
        width="sm:max-w-xl"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {isOwnerOrSupervisor ? (
              <div className="flex items-center gap-2">
                <CommonButton variant="secondary" icon={Pencil} onClick={openEdit}>
                  Edit
                </CommonButton>
                <CommonButton variant="danger" icon={Trash2} onClick={() => setDeleteOpen(true)}>
                  Delete
                </CommonButton>
              </div>
            ) : (
              <span />
            )}
            <CommonButton variant="secondary" onClick={onClose}>
              Close
            </CommonButton>
          </div>
        }
      >
        {isRoomLoading ? (
          <div className="space-y-4" role="status" aria-label="Loading room details">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-1.5 p-2.5 rounded-xl border border-border bg-surface-muted">
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
            <RoomActivityHistorySkeleton withHeading />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Current Status</span>
                <span className="font-bold text-text-primary mt-0.5 block">{formatStatusLabel(detail.status)}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Housekeeper</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {assignedStaff?.name || 'Unassigned'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Cleaning Type</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {CLEANING_TYPE_LABELS[detail.cleaningType] || 'Full Cleaning'}
                </span>
              </div>
            </div>

            <RoomActivityHistory historyRes={historyRes} isLoading={isHistoryLoading} />
          </div>
        )}
      </CommonDrawer>

      <CommonModal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Room">
        <form onSubmit={handleUpdate} className="space-y-4">
          <CommonInput
            label="Room Number"
            value={editForm.roomNumber}
            onChange={(e) => setEditForm((p) => ({ ...p, roomNumber: e.target.value }))}
            required
          />
          <CommonInput
            label="Floor"
            type="number"
            value={editForm.floor}
            onChange={(e) => setEditForm((p) => ({ ...p, floor: e.target.value }))}
            required
          />
          <CommonInput
            label="Room Type"
            value={editForm.roomType}
            onChange={(e) => setEditForm((p) => ({ ...p, roomType: e.target.value }))}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <CommonButton type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </CommonButton>
            <CommonButton type="submit" loading={updateRoomMutation.isPending}>
              Save Changes
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      <CommonModal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete Room">
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Are you sure you want to deactivate <strong className="text-text-primary">Room {roomNumber}</strong>?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <CommonButton type="button" variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </CommonButton>
            <CommonButton
              type="button"
              variant="danger"
              loading={deleteRoomMutation.isPending}
              onClick={handleDelete}
            >
              Delete
            </CommonButton>
          </div>
        </div>
      </CommonModal>
    </>
  )
}
