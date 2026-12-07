import { useState } from 'react'
import { Clock, Pencil, Trash2 } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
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
  const historyLogs = Array.isArray(historyRes?.data)
    ? historyRes.data
    : Array.isArray(historyRes?.data?.history)
      ? historyRes.data.history
      : []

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
        width="sm:max-w-lg"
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
          <div className="space-y-3">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Current Status</span>
                <span className="font-bold text-text-primary mt-0.5 block capitalize">{detail.status}</span>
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

            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Room Activity & Cleaning History
              </h4>
              {isHistoryLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 rounded-lg" />
                  <Skeleton className="h-14 rounded-lg" />
                </div>
              ) : historyLogs.length === 0 ? (
                <div className="p-3 rounded-lg border border-border bg-surface-muted text-xs text-text-secondary">
                  No prior cleaning or verification history recorded yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {historyLogs.map((log, idx) => (
                    <div
                      key={log._id || log.id || idx}
                      className="p-2.5 rounded-lg border border-border bg-surface text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-semibold text-text-primary">
                        <CommonBadge variant="info">{log.action || log.status || 'Update'}</CommonBadge>
                        <span className="text-[10px] text-text-secondary">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                      {log.notes && <p className="text-[11px] text-text-secondary">{log.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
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
