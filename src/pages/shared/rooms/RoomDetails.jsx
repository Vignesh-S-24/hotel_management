import { useMemo, useState } from 'react'
import { BedDouble, Building2, CalendarClock, Layers, Pencil, Sparkles, StickyNote, Trash2, UserRound } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import CommonEmptyState from '../../../components/common/CommonEmptyState'
import CommonInput from '../../../components/common/CommonInput'
import { Skeleton } from '../../../components/common/CommonLoader'
import CommonModal from '../../../components/common/CommonModal'
import { useAuth } from '../../../context/AuthContext'
import { useDeleteRoom, useRoom, useRoomHistory, useUpdateRoom } from '../../../hooks/rooms/useRoomsHooks'
import { extractItem, getId } from '../../../utils/apiData'
import { CLEANING_TYPE_LABELS, ROLES } from '../../../utils/constants'
import { formatStatusLabel } from '../../../utils/formatStatus'
import RoomActivityHistory, { RoomActivityHistorySkeleton } from './RoomActivityHistory'

const ROOM_STATUS_TONES = {
  available: 'success',
  ready: 'success',
  occupied: 'info',
  not_available: 'info',
  checkout_pending: 'warning',
  cleaning_pending: 'warning',
  cleaning_required: 'warning',
  cleaning_assigned: 'primary',
  cleaning_in_progress: 'primary',
  cleaning_completed: 'violet',
  inspection_pending: 'violet',
  verification_pending: 'violet',
  re_cleaning_required: 'error',
  reclean_required: 'error',
  maintenance: 'error',
  out_of_order: 'error',
}
const roomStatusTone = (s) => ROOM_STATUS_TONES[String(s || '').toLowerCase()] || 'neutral'

const fmtDateTime = (v) =>
  v
    ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—'

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?'

/* ---------- pieces ---------- */

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" aria-hidden />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-text-secondary">{label}</p>
        <div className="mt-0.5 truncate text-sm font-semibold text-text-primary">{children}</div>
      </div>
    </div>
  )
}

function RoomOverview({ room, housekeeper }) {
  return (
    <div className="space-y-3">
      {/* Hero */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-soft text-primary">
          <span className="text-[9px] font-semibold uppercase tracking-wider">Room</span>
          <span className="text-lg font-bold leading-tight tabular-nums">{room.roomNumber}</span>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <CommonBadge tone={roomStatusTone(room.status)} dot>
              {formatStatusLabel(room.status)}
            </CommonBadge>
            {room.isActive === false && <CommonBadge tone="error">Inactive</CommonBadge>}
          </div>
          <p className="text-sm font-semibold capitalize text-text-primary">{room.roomType || 'Room'}</p>
          <p className="text-xs text-text-secondary">
            Floor {room.floor ?? '—'} · Updated {fmtDateTime(room.updatedAt)}
          </p>
        </div>
      </div>

      {/* Facts */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Fact icon={UserRound} label="Assigned housekeeper">
          {housekeeper ? (
            <span className="inline-flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-soft text-[9px] font-bold text-primary">
                {initials(housekeeper.name)}
              </span>
              {housekeeper.name}
              {housekeeper.employeeId && (
                <span className="text-xs font-normal text-text-secondary">· {housekeeper.employeeId}</span>
              )}
            </span>
          ) : (
            <span className="font-normal text-text-secondary">Unassigned</span>
          )}
        </Fact>
        <Fact icon={Sparkles} label="Cleaning type">
          {room.cleaningType ? (
            CLEANING_TYPE_LABELS[room.cleaningType] || formatStatusLabel(room.cleaningType)
          ) : (
            <span className="font-normal text-text-secondary">Not set</span>
          )}
        </Fact>
        <Fact icon={Layers} label="Floor">
          {room.floor === 0 ? 'Ground floor' : `Floor ${room.floor ?? '—'}`}
        </Fact>
        <Fact icon={CalendarClock} label="Added on">
          {fmtDateTime(room.createdAt)}
        </Fact>
      </div>

      {room.notes && (
        <div className="flex gap-2.5 rounded-xl border-l-2 border-primary bg-surface-muted px-3 py-2.5">
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" aria-hidden />
          <p className="whitespace-pre-line break-words text-xs leading-5 text-text-primary">{room.notes}</p>
        </div>
      )}
    </div>
  )
}

function RoomOverviewSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-card">
        <Skeleton className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-28 rounded-full" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-44" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted px-3 py-2.5">
            <Skeleton className="h-4 w-4 shrink-0 rounded" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- drawer ---------- */

/**
 * Room drawer for GET /rooms/:id (+ /history). The `room` prop is only used for its id;
 * everything displayed comes from the API.
 */
export default function RoomDetails({ room, hkStaffList = [], onClose }) {
  const { user } = useAuth()
  const roomId = getId(room)
  const roomQuery = useRoom(roomId)
  const { data: historyRes, isLoading: isHistoryLoading } = useRoomHistory(roomId)
  const updateRoomMutation = useUpdateRoom()
  const deleteRoomMutation = useDeleteRoom()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editForm, setEditForm] = useState({ roomNumber: '', floor: '', roomType: '', notes: '' })

  const detail = useMemo(() => {
    const raw = extractItem(roomQuery.data, 'room')
    return raw && getId(raw) ? raw : null
  }, [roomQuery.data])

  // assignedHousekeeper may be populated ({ name, employeeId }) or a bare id.
  const housekeeper = useMemo(() => {
    const ref = detail?.assignedHousekeeper
    if (!ref) return null
    if (typeof ref === 'object' && ref.name) return ref
    const id = typeof ref === 'object' ? getId(ref) : ref
    return hkStaffList.find((u) => getId(u) === id || u.staffId === id) || null
  }, [detail, hkStaffList])

  if (!roomId) return null
  const isOwnerOrSupervisor = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  const openEdit = () => {
    setEditForm({
      roomNumber: detail.roomNumber || '',
      floor: String(detail.floor ?? ''),
      roomType: detail.roomType || '',
      notes: detail.notes || '',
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
          notes: editForm.notes.trim(),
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
        open
        onClose={onClose}
        title={detail ? `Room ${detail.roomNumber}` : 'Room details'}
        description={
          detail ? (
            <span className="inline-flex items-center gap-1.5 capitalize">
              <BedDouble className="h-3.5 w-3.5" aria-hidden />
              {detail.roomType || 'Room'} · Floor {detail.floor ?? '—'}
            </span>
          ) : (
            'Loading room…'
          )
        }
        width="sm:max-w-xl"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {isOwnerOrSupervisor && detail ? (
              <div className="flex items-center gap-2">
                <CommonButton variant="outline" icon={Pencil} onClick={openEdit}>
                  Edit
                </CommonButton>
                <CommonButton
                  variant="outline"
                  icon={Trash2}
                  className="text-error hover:border-error/40 hover:bg-error-soft"
                  onClick={() => setDeleteOpen(true)}
                >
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
        {roomQuery.isError ? (
          <CommonEmptyState
            variant="error"
            compact
            icon={Building2}
            title="Couldn't load this room"
            description="Check your connection and try again."
            action={
              <CommonButton variant="secondary" onClick={() => roomQuery.refetch()}>
                Retry
              </CommonButton>
            }
          />
        ) : roomQuery.isLoading || !detail ? (
          <div className="space-y-5" role="status" aria-label="Loading room details">
            <RoomOverviewSkeleton />
            <RoomActivityHistorySkeleton withHeading />
          </div>
        ) : (
          <div className="space-y-5">
            <RoomOverview room={detail} housekeeper={housekeeper} />
            <RoomActivityHistory historyRes={historyRes} isLoading={isHistoryLoading} />
          </div>
        )}
      </CommonDrawer>

      <CommonModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit room"
        description={detail ? `Room ${detail.roomNumber}` : undefined}
        footer={
          <>
            <CommonButton variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </CommonButton>
            <CommonButton type="submit" form="room-edit-form" loading={updateRoomMutation.isPending}>
              Save changes
            </CommonButton>
          </>
        }
      >
        <form id="room-edit-form" onSubmit={handleUpdate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CommonInput
              label="Room number"
              required
              value={editForm.roomNumber}
              onChange={(e) => setEditForm((p) => ({ ...p, roomNumber: e.target.value }))}
            />
            <CommonInput
              label="Floor"
              type="number"
              required
              value={editForm.floor}
              onChange={(e) => setEditForm((p) => ({ ...p, floor: e.target.value }))}
            />
          </div>
          <CommonInput
            label="Room type"
            required
            value={editForm.roomType}
            onChange={(e) => setEditForm((p) => ({ ...p, roomType: e.target.value }))}
          />
          <CommonInput
            label="Notes"
            multiline
            rows={3}
            value={editForm.notes}
            onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Optional"
          />
        </form>
      </CommonModal>

      <CommonModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        size="sm"
        title="Deactivate room?"
        footer={
          <>
            <CommonButton variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </CommonButton>
            <CommonButton variant="danger" loading={deleteRoomMutation.isPending} onClick={handleDelete}>
              Deactivate
            </CommonButton>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          <strong className="text-text-primary">Room {detail?.roomNumber}</strong> will be deactivated and hidden from
          daily operations. Its history is kept.
        </p>
      </CommonModal>
    </>
  )
}
