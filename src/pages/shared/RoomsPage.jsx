import { useMemo, useState } from 'react'
import {
  Clock,
  Wrench,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import {
  CLEANING_TYPES,
  CLEANING_TYPE_LABELS,
  ROLES,
  ROOM_STATUS,
  ROOM_STATUS_LABELS,
} from '../../utils/constants'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import AddRoomModal from './rooms/AddRoomModal'
import AddRoomTypeModal from './rooms/AddRoomTypeModal'
import AssignRoomModal from './rooms/AssignRoomModal'
import RenamePropertyModal from './rooms/RenamePropertyModal'
import SubmitRoomCleaningModal from './rooms/SubmitRoomCleaningModal'
import VerifyRoomModal from './rooms/VerifyRoomModal'

export default function RoomsPage() {
  const { user, users } = useAuth()
  const {
    rooms,
    assignRoomCleaning,
    updateRoomCleaningStatus,
    submitRoomCleaning,
    verifyRoomCleaning,
    guestCheckout,
    markRoomOccupied,
    activityLogs = [],
    maintenanceRequests = [],
  } = useData()
const [filterFloor, setFilterFloor] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')

  // Modals state
  const [selectedRoomForAssign, setSelectedRoomForAssign] = useState(null)

  // Room Details & History modal (APK: RoomDetailScreen & RoomHistoryScreen)
  const [selectedRoomForDetails, setSelectedRoomForDetails] = useState(null)

  // Cleaning submission modal
  const [selectedRoomForClean, setSelectedRoomForClean] = useState(null)

  // Add Room / Add Room Type / Rename Property modals
  const [addRoomOpen, setAddRoomOpen] = useState(false)
  const [addRoomTypeOpen, setAddRoomTypeOpen] = useState(false)
  const [renamePropertyOpen, setRenamePropertyOpen] = useState(false)
  const [customRooms, setCustomRooms] = useState([])
  const [customRoomTypes, setCustomRoomTypes] = useState([])
  const [propertyNames, setPropertyNames] = useState({})

  // FO Verification modal
  const [selectedRoomForVerify, setSelectedRoomForVerify] = useState(null)

  const isSupervisorOrOwner = user?.role === ROLES.SUPERVISOR || user?.role === ROLES.OWNER
  const isFO = user?.role === ROLES.FO || isSupervisorOrOwner

  const hkStaffList = users.filter((u) => u.role === ROLES.HK)

  const allRooms = useMemo(() => [...rooms, ...customRooms], [rooms, customRooms])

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

  const handleAddRoom = (data) => {
    const newRoom = {
      id: `r-custom-${Date.now()}`,
      number: data.number.trim(),
      floor: Number(data.floor),
      type: data.type,
      status: data.status,
      cleaningType: CLEANING_TYPES.FULL_CLEANING,
      assignedHkId: null,
      cleaningPhotos: [],
      verificationRemarks: null,
      updatedAt: new Date().toISOString(),
    }
    setCustomRooms((prev) => [...prev, newRoom])
    toast.success(`Room ${newRoom.number} added`)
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

  const handleAssign = (room, data) => {
    const isReassignment = Boolean(room.assignedHkId && room.assignedHkId !== data.assignedHk)
    assignRoomCleaning(room.id, data.assignedHk, data.cleaningType, (data.reassignmentReason || '').trim())
    toast.success(
      isReassignment ? `Room ${room.number} Reassigned` : `Room ${room.number} Assigned`,
      `Cleaning type: ${CLEANING_TYPE_LABELS[data.cleaningType]}`
    )
  }

  const handleSubmitCleaning = (room, data) => {
    submitRoomCleaning(room.id, {
      photos: [],
      remarks: data.remarks || '',
    })
    toast.success(`Room ${room.number} Submitted`)
  }

  const handleVerify = (room, isApproved, remarks) => {
    verifyRoomCleaning(room.id, isApproved, remarks)
    toast.info(isApproved ? `Room ${room.number} marked READY` : `Room ${room.number} sent for recleaning`)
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
          <CommonButton variant="primary" onClick={() => setAddRoomOpen(true)}>
            Add room
          </CommonButton>
          <CommonButton variant="secondary" onClick={() => setAddRoomTypeOpen(true)}>
            Add room type
          </CommonButton>
          <CommonButton variant="secondary" onClick={() => setRenamePropertyOpen(true)}>
            Rename property
          </CommonButton>
        </div>
      </div>

      {/* Availability by room type */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
          <h2 className="text-sm font-bold text-text-primary">Availability by room type</h2>
        </div>

        <CommonTable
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
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filteredRooms.map((room) => {
            const isAssignedToMe = Boolean(user?.staffId && room.assignedHkId === user?.staffId)
            const assignedStaff = users.find((u) => u.staffId === room.assignedHkId)
            const isOccupied = room.status === ROOM_STATUS.OCCUPIED || room.status === ROOM_STATUS.NOT_AVAILABLE
            const isNeedsCleaning =
              room.status === ROOM_STATUS.CLEANING_PENDING ||
              room.status === ROOM_STATUS.CLEANING_REQUIRED ||
              room.status === ROOM_STATUS.CHECKOUT_PENDING
            const isAssignableCleaning =
              room.status === ROOM_STATUS.CLEANING_PENDING ||
              room.status === ROOM_STATUS.CLEANING_REQUIRED ||
              room.status === ROOM_STATUS.CLEANING_ASSIGNED ||
              room.status === ROOM_STATUS.RECLEAN_REQUIRED ||
              room.status === ROOM_STATUS.RE_CLEANING_REQUIRED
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
                  <div className="text-sm font-bold text-text-primary leading-tight">
                    {room.number}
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

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {isFO && isOccupied && (
                    <CommonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => guestCheckout(room.id)}
                    >
                      Check out
                    </CommonButton>
                  )}

                  {isSupervisorOrOwner && isNeedsCleaning && (
                    <CommonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedRoomForAssign(room)}
                    >
                      Assign HK
                    </CommonButton>
                  )}

                  {(isAssignedToMe || isSupervisorOrOwner) && isAssignableCleaning && (
                    <CommonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => updateRoomCleaningStatus(room.id, ROOM_STATUS.CLEANING_IN_PROGRESS)}
                    >
                      Start cleaning
                    </CommonButton>
                  )}

                  {(isAssignedToMe || isSupervisorOrOwner) &&
                    room.status === ROOM_STATUS.CLEANING_IN_PROGRESS && (
                      <CommonButton
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedRoomForClean(room)}
                      >
                        Submit proof
                      </CommonButton>
                    )}

                  {isFO && isVerifyPending && (
                    <CommonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedRoomForVerify(room)}
                    >
                      Verify
                    </CommonButton>
                  )}

                  {isFO && isReadyOrAvailable && (
                    <CommonButton
                      variant="secondary"
                      size="sm"
                      onClick={() => markRoomOccupied(room.id)}
                    >
                      Check in
                    </CommonButton>
                  )}

                  <CommonButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedRoomForDetails(room)}
                  >
                    Details
                  </CommonButton>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <AssignRoomModal
        room={selectedRoomForAssign}
        onClose={() => setSelectedRoomForAssign(null)}
        onAssign={handleAssign}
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

      {/* Drawer: Room Details & Historical Timeline (APK: RoomDetailScreen & RoomHistoryScreen) */}
      {selectedRoomForDetails && (
        <CommonDrawer
          open={Boolean(selectedRoomForDetails)}
          onClose={() => setSelectedRoomForDetails(null)}
          title={`Room ${selectedRoomForDetails.number} — Details & History`}
          description={`${selectedRoomForDetails.type} · Floor ${selectedRoomForDetails.floor}`}
          width="sm:max-w-lg"
          footer={
            <CommonButton
              variant="secondary"
              onClick={() => setSelectedRoomForDetails(null)}
            >
              Close
            </CommonButton>
          }
        >
          <div className="space-y-4">
            {/* Room Profile Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Current Status</span>
                <span className="font-bold text-text-primary mt-0.5 block">{selectedRoomForDetails.status}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Housekeeper</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {users.find((u) => u.staffId === selectedRoomForDetails.assignedHkId)?.name || 'Unassigned'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Cleaning Type</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {CLEANING_TYPE_LABELS[selectedRoomForDetails.cleaningType] || 'Full Cleaning'}
                </span>
              </div>
            </div>

            {/* Reassignment info if present */}
            {selectedRoomForDetails.reassignmentReason && (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs">
                <span className="font-bold text-amber-800 dark:text-amber-400 block mb-0.5">
                  Latest Reassignment Note:
                </span>
                <p className="text-text-secondary italic">&quot;{selectedRoomForDetails.reassignmentReason}&quot;</p>
              </div>
            )}

            {/* Active Repairs / Maintenance for this room */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-amber-600" />
                Active Maintenance / Repairs
              </h4>
              {(() => {
                const roomRepairs = maintenanceRequests.filter(
                  (m) => m.roomId === selectedRoomForDetails.id || m.roomNumber === selectedRoomForDetails.number
                )
                if (roomRepairs.length === 0) {
                  return (
                    <div className="p-2.5 rounded-lg border border-border bg-surface-muted text-xs text-text-secondary">
                      No reported maintenance issues or defect tickets for Room {selectedRoomForDetails.number}.
                    </div>
                  )
                }
                return (
                  <div className="space-y-1.5">
                    {roomRepairs.map((rep) => (
                      <div
                        key={rep.id}
                        className="p-2.5 rounded-lg border border-border bg-surface flex items-center justify-between text-xs"
                      >
                        <div>
                          <strong className="text-text-primary">{rep.title}</strong>
                          <span className="text-[11px] text-text-secondary block">{rep.category} · Assigned: {rep.assignedTo || 'Technician'}</span>
                        </div>
                        <CommonBadge tone={rep.status === 'COMPLETED' ? 'success' : 'warning'}>
                          {rep.status}
                        </CommonBadge>
                      </div>
                    ))}
                  </div>
                )
              })()}
            </div>

            {/* Historical Cleaning & Operation Audit Log for this room */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Room Activity & Cleaning History
              </h4>
              {(() => {
                const roomLogs = (activityLogs || []).filter(
                  (log) =>
                    log.details?.includes(`Room ${selectedRoomForDetails.number}`) ||
                    log.action?.includes(`Room ${selectedRoomForDetails.number}`) ||
                    log.roomId === selectedRoomForDetails.id
                )
                if (roomLogs.length === 0) {
                  return (
                    <div className="p-3 rounded-lg border border-border bg-surface-muted text-xs text-text-secondary">
                      Initial room cycle logged. No prior turnover history entries recorded yet.
                    </div>
                  )
                }
                return (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {roomLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-lg border border-border bg-surface text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-semibold text-text-primary">
                          <span className="text-primary">{log.action}</span>
                          <span className="text-[10px] text-text-secondary">
                            {new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-text-secondary">{log.details}</p>
                        <span className="text-[10px] text-text-muted italic block">By: {log.user}</span>
                      </div>
                    ))}
                  </div>
                )
              })()}
            </div>
          </div>
        </CommonDrawer>
      )}

      <AddRoomModal
        open={addRoomOpen}
        onClose={() => setAddRoomOpen(false)}
        onSubmitRoom={handleAddRoom}
        roomTypes={roomTypes}
        getFloorLabel={getFloorLabel}
      />

      <AddRoomTypeModal
        open={addRoomTypeOpen}
        onClose={() => setAddRoomTypeOpen(false)}
        onSubmitRoomType={handleAddRoomType}
      />

      <RenamePropertyModal
        open={renamePropertyOpen}
        onClose={() => setRenamePropertyOpen(false)}
        onSubmitRename={handleRenameProperty}
        getFloorLabel={getFloorLabel}
      />
    </div>
  )
}
