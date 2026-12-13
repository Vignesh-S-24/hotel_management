import { useMemo, useState } from 'react'
import {
  Camera,
  Clock,
  Eye,
  LogIn,
  LogOut,
  Pencil,
  PlayCircle,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import { useData } from '../../context/DataContext'
import {
  useRooms,
  useCreateRoom,
  useUpdateRoom,
  useDeleteRoom,
  useUpdateRoomStatus,
  useAssignRoomHousekeeping,
} from '../../hooks/rooms/useRoomsHooks'
import { useVerifyRoom } from '../../hooks/roomVerification/useRoomVerificationHooks'
import { useUsers } from '../../hooks/users/useUsersHooks'
import { useDebounce } from '../../hooks/useDebounce'
import {

  ROLES,
  ROOM_STATUS,
  ROOM_STATUS_LABELS,
} from '../../utils/constants'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import { Skeleton } from '../../components/common/CommonLoader'
import AddRoomModal from './rooms/AddRoomModal'
import EditRoomModal from './rooms/EditRoomModal'
import AddRoomTypeModal from './rooms/AddRoomTypeModal'
import AssignRoomModal from './rooms/AssignRoomModal'
import RenamePropertyModal from './rooms/RenamePropertyModal'
import SubmitRoomCleaningModal from './rooms/SubmitRoomCleaningModal'
import VerifyRoomModal from './rooms/VerifyRoomModal'
import RoomDetails from './rooms/RoomDetails'
import UpdateRoomStatusModal from './rooms/UpdateRoomStatusModal'

export default function RoomsPage() {
  const { user } = useAuth()
  const [filterFloor, setFilterFloor] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 350)

  const { data: roomsRes, isLoading: isRoomsLoading } = useRooms({
    ...(filterFloor !== 'all' ? { floor: filterFloor } : {}),
    ...(filterType !== 'all' ? { roomType: filterType } : {}),
    ...(filterStatus !== 'all' ? { status: filterStatus } : {}),
    ...(debouncedSearch.trim() ? { roomNumber: debouncedSearch.trim() } : {}),
  })
  const rawRooms = Array.isArray(roomsRes?.data?.rooms)
    ? roomsRes.data.rooms
    : Array.isArray(roomsRes?.data)
      ? roomsRes.data
      : Array.isArray(roomsRes)
        ? roomsRes
        : []
  const rooms = useMemo(
    () =>
      rawRooms.map((r) => ({
        ...r,
        id: r._id || r.id,
        number: r.roomNumber || r.number,
        type: r.roomType || r.type,
        assignedHkId: r.assignedHousekeeper?._id || r.assignedHousekeeper || r.assignedHkId || null,
      })),
    [rawRooms],
  )
  const { data: hkUsersRes } = useUsers(
    { role: ROLES.HK },
    { enabled: user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR },
  )
  const hkStaffList = Array.isArray(hkUsersRes?.data?.users)
    ? hkUsersRes.data.users
    : Array.isArray(hkUsersRes?.data)
      ? hkUsersRes.data
      : Array.isArray(hkUsersRes)
        ? hkUsersRes
        : []
  const createRoomMutation = useCreateRoom()
  const updateRoomMutation = useUpdateRoom()
  const deleteRoomMutation = useDeleteRoom()
  const updateRoomStatusMutation = useUpdateRoomStatus()
  const assignRoomHkMutation = useAssignRoomHousekeeping()
  const verifyRoomMutation = useVerifyRoom()
  const {
    submitRoomCleaning,
  } = useData()

  const [selectedRoomForAssign, setSelectedRoomForAssign] = useState(null)

  const [selectedRoomForDetails, setSelectedRoomForDetails] = useState(null)

  const [selectedRoomForClean, setSelectedRoomForClean] = useState(null)

  const [addRoomOpen, setAddRoomOpen] = useState(false)
  const [addRoomTypeOpen, setAddRoomTypeOpen] = useState(false)
  const [renamePropertyOpen, setRenamePropertyOpen] = useState(false)
  const [customRoomTypes, setCustomRoomTypes] = useState([])
  const [propertyNames, setPropertyNames] = useState({})

  // FO Verification modal
  const [selectedRoomForVerify, setSelectedRoomForVerify] = useState(null)
  const [selectedRoomForEdit, setSelectedRoomForEdit] = useState(null)
  const [selectedRoomForDelete, setSelectedRoomForDelete] = useState(null)
  const [statusModal, setStatusModal] = useState(null)

  const isSupervisorOrOwner = user?.role === ROLES.SUPERVISOR || user?.role === ROLES.OWNER
  const isFO = user?.role === ROLES.FO || isSupervisorOrOwner

  const allRooms = rooms

  const roomTypes = useMemo(() => {
    const set = new Set([...allRooms.map((r) => r.type).filter(Boolean), ...customRoomTypes])
    return Array.from(set).sort()
  }, [allRooms, customRoomTypes])

  const getFloorLabel = (floor) => propertyNames[String(floor)] || `Floor ${floor}`

  const availabilityRows = useMemo(() => {
    const map = new Map()
    allRooms.forEach((r) => {
      const floorLabel = getFloorLabel(r.floor)
      const typeLabel = r.type || 'Standard'
      const key = `${r.floor}::${typeLabel}`
      if (!map.has(key)) {
        map.set(key, {
          key,
          floor: r.floor,
          floorLabel,
          type: typeLabel,
          total: 0,
          availableNow: 0,
        })
      }
      const row = map.get(key)
      row.total += 1
      if (r.status === ROOM_STATUS.AVAILABLE || r.status === ROOM_STATUS.READY) {
        row.availableNow += 1
      }
    })
    return Array.from(map.values()).sort((a, b) => a.floor - b.floor || a.type.localeCompare(b.type))
  }, [allRooms, propertyNames])

  const filteredRooms = allRooms.filter((r) => {
    if (filterFloor !== 'all' && r.floor !== Number(filterFloor)) return false
    if (filterType !== 'all' && r.type !== filterType) return false
    if (filterStatus !== 'all' && r.status !== filterStatus) return false
    return true
  })

  const handleAddRoom = async (data) => {
    try {
      await createRoomMutation.mutateAsync({
        roomNumber: data.number,
        floor: Number(data.floor),
        roomType: data.type,
        status: data.status,
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleEditRoom = async (room, data) => {
    try {
      await updateRoomMutation.mutateAsync({
        id: room._id || room.id,
        data: {
          roomNumber: data.number,
          floor: Number(data.floor),
          roomType: data.type,
          status: data.status,
        },
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleDeleteRoom = async () => {
    if (!selectedRoomForDelete) return
    try {
      await deleteRoomMutation.mutateAsync(selectedRoomForDelete._id || selectedRoomForDelete.id)
      setSelectedRoomForDelete(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleAddRoomType = (data) => {
    const typeName = data.name.trim()
    if (!roomTypes.includes(typeName)) {
      setCustomRoomTypes((prev) => [...prev, typeName])
    }
    toast.success(`Room type "${typeName}" added`)
  }

  const handleRenameProperty = (data) => {
    const nextName = data.propertyName.trim()
    setPropertyNames((prev) => ({ ...prev, [data.targetFloor]: nextName }))
    toast.success(`Updated to "${nextName}"`)
  }

  const getTopBorderClass = (status) => {
    switch (status) {
      case ROOM_STATUS.AVAILABLE:
      case ROOM_STATUS.READY:
        return 'border-t-emerald-600'
      case ROOM_STATUS.CLEANING_ASSIGNED:
      case ROOM_STATUS.CLEANING_IN_PROGRESS:
      case ROOM_STATUS.CLEANING_COMPLETED:
      case ROOM_STATUS.VERIFICATION_PENDING:
      case ROOM_STATUS.INSPECTION_PENDING:
        return 'border-t-amber-500'
      case ROOM_STATUS.CLEANING_PENDING:
      case ROOM_STATUS.CLEANING_REQUIRED:
      case ROOM_STATUS.RECLEAN_REQUIRED:
      case ROOM_STATUS.RE_CLEANING_REQUIRED:
        return 'border-t-red-600'
      default:
        return 'border-t-slate-400'
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case ROOM_STATUS.OCCUPIED:
      case ROOM_STATUS.NOT_AVAILABLE:
        return <CommonBadge tone="neutral">Occupied</CommonBadge>
      case ROOM_STATUS.AVAILABLE:
        return <CommonBadge tone="success">Available</CommonBadge>
      case ROOM_STATUS.CHECKOUT_PENDING:
        return <CommonBadge tone="warning">Checkout Pending</CommonBadge>
      case ROOM_STATUS.CLEANING_PENDING:
      case ROOM_STATUS.CLEANING_REQUIRED:
        return <CommonBadge tone="error">Needs Cleaning</CommonBadge>
      case ROOM_STATUS.CLEANING_ASSIGNED:
        return <CommonBadge tone="info">Cleaning Assigned</CommonBadge>
      case ROOM_STATUS.CLEANING_IN_PROGRESS:
        return <CommonBadge tone="info">Cleaning In Progress</CommonBadge>
      case ROOM_STATUS.CLEANING_COMPLETED:
        return <CommonBadge tone="violet">Cleaning Done</CommonBadge>
      case ROOM_STATUS.VERIFICATION_PENDING:
      case ROOM_STATUS.INSPECTION_PENDING:
        return <CommonBadge tone="violet" dot>Inspection Pending</CommonBadge>
      case ROOM_STATUS.RECLEAN_REQUIRED:
      case ROOM_STATUS.RE_CLEANING_REQUIRED:
        return <CommonBadge tone="warning">Re-clean Required</CommonBadge>
      case ROOM_STATUS.READY:
        return <CommonBadge tone="success">Ready</CommonBadge>
      default: {
        const formatted = String(status || 'Unknown')
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
        return <CommonBadge tone="neutral">{formatted}</CommonBadge>
      }
    }
  }

  const handleAssign = async (room, data) => {
    const notes = (data.reassignmentReason || '').trim()
    try {
      await assignRoomHkMutation.mutateAsync({
        id: room._id || room.id,
        data: {
          housekeeperId: data.assignedHk,
          ...(notes ? { notes } : {}),
        },
      })
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleSubmitCleaning = (room, data) => {
    submitRoomCleaning(room.id, {
      photos: [],
      remarks: data.remarks || '',
    })
    toast.success(`Room ${room.number} Submitted`)
  }

  const handleVerify = async (room, isApproved, remarks) => {
    const comments = (remarks || '').trim()
    try {
      await verifyRoomMutation.mutateAsync({
        roomId: room._id || room.id,
        data: {
          result: isApproved ? 'approved' : 'rejected',
          ...(comments ? { comments } : {}),
        },
      })
      toast.info(isApproved ? `Room ${room.number} marked READY` : `Room ${room.number} sent for recleaning`)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text-primary tracking-tight">
            Rooms & availability
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can(user, MODULES.ROOMS, ACTIONS.CREATE) && (
            <>
              <CommonButton variant="primary" onClick={() => setAddRoomOpen(true)}>
                Add room
              </CommonButton>
              <CommonButton variant="secondary" onClick={() => setAddRoomTypeOpen(true)}>
                Add room type
              </CommonButton>
            </>
          )}
          {can(user, MODULES.ROOMS, ACTIONS.UPDATE) && (
            <CommonButton variant="secondary" onClick={() => setRenamePropertyOpen(true)}>
              Rename property
            </CommonButton>
          )}
        </div>
      </div>

      {/* Availability by room type */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
          <h2 className="text-sm font-bold text-text-primary">Availability by room type</h2>
        </div>

        <CommonTable
          loading={isRoomsLoading}
          rowKey="key"
          rows={availabilityRows}
          columns={[
            { key: 'floorLabel', header: 'Floor', primary: true },
            { key: 'type', header: 'Type' },
            { key: 'total', header: 'Total', className: 'tabular-nums' },
            { key: 'availableNow', header: 'Available now', className: 'tabular-nums' },
          ]}
        />
      </section>

      {/* Room board */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
          <h2 className="text-sm font-bold text-text-primary">
            Room board ({filteredRooms.length})
          </h2>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-56">
            <CommonInput
              icon={Search}
              placeholder="Search room number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <CommonSelect
            value={filterFloor}
            onChange={(e) => setFilterFloor(e.target.value)}
            options={[
              { value: 'all', label: 'All floors' },
              { value: '1', label: getFloorLabel(1) },
              { value: '2', label: getFloorLabel(2) },
              { value: '3', label: getFloorLabel(3) },
              { value: '4', label: getFloorLabel(4) },
            ]}
            className="w-40"
          />

          <CommonSelect
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            options={[
              { value: 'all', label: 'All room types' },
              ...roomTypes.map((type) => ({ value: type, label: type })),
            ]}
            className="w-44"
          />

          <CommonSelect
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            options={[
              { value: 'all', label: 'All statuses' },
              ...Object.entries(ROOM_STATUS).map(([, val]) => ({
                value: val,
                label: ROOM_STATUS_LABELS[val],
              })),
            ]}
            className="w-48"
          />
        </div>

        {/* Rooms Grid */}
        {isRoomsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filteredRooms.map((room) => {
            const isAssignedToMe = Boolean(
              (user?._id || user?.id || user?.staffId) &&
                (room.assignedHkId === (user?._id || user?.id) || room.assignedHkId === user?.staffId),
            )
            const assignedStaff = hkStaffList.find(
              (u) => (u._id || u.id) === room.assignedHkId || u.staffId === room.assignedHkId,
            )
            const isOccupied = room.status === ROOM_STATUS.OCCUPIED || room.status === ROOM_STATUS.NOT_AVAILABLE
            const isNeedsCleaning =
              room.status === ROOM_STATUS.CLEANING_PENDING ||
              room.status === ROOM_STATUS.CLEANING_REQUIRED ||
              room.status === ROOM_STATUS.CHECKOUT_PENDING
            const isVerifyPending =
              room.status === ROOM_STATUS.VERIFICATION_PENDING ||
              room.status === ROOM_STATUS.INSPECTION_PENDING ||
              room.status === ROOM_STATUS.CLEANING_COMPLETED
            const isReadyOrAvailable =
              room.status === ROOM_STATUS.READY || room.status === ROOM_STATUS.AVAILABLE

            return (
              <div
                key={room.id}
                className={`bg-surface rounded-xl border border-border border-t-4 ${getTopBorderClass(room.status)} p-3.5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-3`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-bold text-text-primary leading-tight">
                      {room.number}
                    </div>
                    <CommonActionMenu
                      label={`Actions for room ${room.number}`}
                      items={[
                        { label: 'View details', icon: Eye, onClick: () => setSelectedRoomForDetails(room) },
                        {
                          label: 'Check out',
                          icon: LogOut,
                          divider: true,
                          hidden: !(can(user, MODULES.ROOMS, ACTIONS.UPDATE) && isFO && isOccupied),
                          onClick: () => setStatusModal({ room, status: ROOM_STATUS.CLEANING_REQUIRED, notes: '' }),
                        },
                        {
                          label: 'Assign housekeeper',
                          icon: UserCheck,
                          hidden: !(can(user, MODULES.ROOMS, ACTIONS.UPDATE) && isSupervisorOrOwner && isNeedsCleaning),
                          onClick: () => setSelectedRoomForAssign(room),
                        },
                        {
                          label: 'Start cleaning',
                          icon: PlayCircle,
                          hidden: !(
                            (can(user, MODULES.CLEANING, ACTIONS.CREATE) || can(user, MODULES.CLEANING, ACTIONS.UPDATE)) &&
                            (isAssignedToMe || isSupervisorOrOwner) &&
                            (room.status === ROOM_STATUS.CLEANING_ASSIGNED || room.status === ROOM_STATUS.RE_CLEANING_REQUIRED)
                          ),
                          onClick: () => setStatusModal({ room, status: ROOM_STATUS.CLEANING_IN_PROGRESS, notes: '' }),
                        },
                        {
                          label: 'Submit proof',
                          icon: Camera,
                          hidden: !(can(user, MODULES.CLEANING, ACTIONS.UPDATE) && (isAssignedToMe || isSupervisorOrOwner) && room.status === ROOM_STATUS.CLEANING_IN_PROGRESS),
                          onClick: () => setSelectedRoomForClean(room),
                        },
                        {
                          label: 'Verify room',
                          icon: ShieldCheck,
                          tone: 'success',
                          hidden: !(can(user, MODULES.ROOM_VERIFICATION, ACTIONS.VERIFY) && isFO && isVerifyPending),
                          onClick: () => setSelectedRoomForVerify(room),
                        },
                        {
                          label: 'Check in',
                          icon: LogIn,
                          hidden: !(can(user, MODULES.ROOMS, ACTIONS.UPDATE) && isFO && isReadyOrAvailable),
                          onClick: () => setStatusModal({ room, status: ROOM_STATUS.NOT_AVAILABLE, notes: '' }),
                        },
                        {
                          label: 'Edit room',
                          icon: Pencil,
                          divider: true,
                          hidden: !can(user, MODULES.ROOMS, ACTIONS.UPDATE),
                          onClick: () => setSelectedRoomForEdit(room),
                        },
                        {
                          label: 'Delete room',
                          icon: Trash2,
                          tone: 'danger',
                          hidden: !can(user, MODULES.ROOMS, ACTIONS.DELETE),
                          onClick: () => setSelectedRoomForDelete(room),
                        },
                      ]}
                    />
                  </div>
                  <div className="text-xs text-text-secondary truncate">
                    {getFloorLabel(room.floor)} · {room.type}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {getStatusBadge(room.status)}
                  </div>
                  {assignedStaff && (
                    <div className="text-xs text-text-secondary truncate pt-0.5">
                      {assignedStaff.name}
                    </div>
                  )}
                </div>

              </div>
            )
          })}
        </div>
        )}
      </section>

      <AssignRoomModal
        room={selectedRoomForAssign}
        onClose={() => setSelectedRoomForAssign(null)}
        onSubmitAssign={handleAssign}
        hkStaffList={hkStaffList}
      />

      <SubmitRoomCleaningModal
        room={selectedRoomForClean}
        onClose={() => setSelectedRoomForClean(null)}
        onSubmitCleaning={handleSubmitCleaning}
      />

      <VerifyRoomModal
        room={selectedRoomForVerify}
        onClose={() => setSelectedRoomForVerify(null)}
        onVerify={handleVerify}
      />

      <RoomDetails
        room={selectedRoomForDetails}
        hkStaffList={hkStaffList}
        onClose={() => setSelectedRoomForDetails(null)}
      />

      <AddRoomModal
        open={addRoomOpen}
        onClose={() => setAddRoomOpen(false)}
        roomTypes={roomTypes}
        getFloorLabel={getFloorLabel}
        loading={createRoomMutation.isPending}
        onSubmitRoom={handleAddRoom}
      />

      <EditRoomModal
        room={selectedRoomForEdit}
        onClose={() => setSelectedRoomForEdit(null)}
        roomTypes={roomTypes}
        getFloorLabel={getFloorLabel}
        loading={updateRoomMutation.isPending}
        onSubmitRoom={handleEditRoom}
      />

      <CommonModal
        open={Boolean(selectedRoomForDelete)}
        onClose={() => setSelectedRoomForDelete(null)}
        title={selectedRoomForDelete ? `Delete room ${selectedRoomForDelete.number}?` : 'Delete room?'}
        description="This action cannot be undone. The room will be permanently removed from the property board."
      >
        <div className="flex justify-end gap-2 pt-2">
          <CommonButton variant="secondary" onClick={() => setSelectedRoomForDelete(null)}>
            Cancel
          </CommonButton>
          <CommonButton
            variant="danger"
            loading={deleteRoomMutation.isPending}
            onClick={handleDeleteRoom}
          >
            Delete room
          </CommonButton>
        </div>
      </CommonModal>

      <AddRoomTypeModal
        open={addRoomTypeOpen}
        onClose={() => setAddRoomTypeOpen(false)}
        onSubmit={handleAddRoomType}
      />

      <RenamePropertyModal
        open={renamePropertyOpen}
        onClose={() => setRenamePropertyOpen(false)}
        floors={Array.from(new Set(allRooms.map((r) => String(r.floor)))).sort()}
        propertyNames={propertyNames}
        onSubmit={handleRenameProperty}
      />

      <UpdateRoomStatusModal
        statusModal={statusModal}
        onClose={() => setStatusModal(null)}
        onChangeNotes={(notes) => setStatusModal((prev) => ({ ...prev, notes }))}
        loading={updateRoomStatusMutation.isPending}
        onConfirm={async (e) => {
          e.preventDefault()
          try {
            const notes = statusModal.notes.trim()
            await updateRoomStatusMutation.mutateAsync({
              id: statusModal.room._id || statusModal.room.id,
              data: {
                status: statusModal.status,
                ...(notes ? { notes } : {}),
              },
            })
            setStatusModal(null)
          } catch {
            /* error toast handled globally by axiosInstance */
          }
        }}
      />
    </div>
  )
}
