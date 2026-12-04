import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import {
  BedDouble,
  Sparkles,
  Upload,
  UserCheck,
  CheckCircle2,
  XCircle,
  History,
  Info,
  Clock,
  Wrench,
  AlertTriangle,
  User,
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
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonSelect from '../../components/common/CommonSelect'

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
  const toast = useToast()

  const [filterFloor, setFilterFloor] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')

  // Modals state
  const [selectedRoomForAssign, setSelectedRoomForAssign] = useState(null)

  // Room Details & History modal (APK: RoomDetailScreen & RoomHistoryScreen)
  const [selectedRoomForDetails, setSelectedRoomForDetails] = useState(null)

  // Cleaning submission modal
  const [selectedRoomForClean, setSelectedRoomForClean] = useState(null)

  const assignSchema = yup.object({
    cleaningType: yup.string().required('Cleaning activity type is required'),
    assignedHk: yup.string().required('Please select housekeeping staff'),
    reassignmentReason: yup.string().trim().when('assignedHk', {
      is: (val) => Boolean(selectedRoomForAssign?.assignedHkId && selectedRoomForAssign.assignedHkId !== val),
      then: (s) => s.required('Reassignment reason is required'),
      otherwise: (s) => s.notRequired(),
    }),
  })

  const cleanSchema = yup.object({
    remarks: yup.string().trim(),
  })

  const assignForm = useForm({
    resolver: yupResolver(assignSchema),
    defaultValues: {
      cleaningType: CLEANING_TYPES.FULL_CLEANING,
      assignedHk: '',
      reassignmentReason: '',
    },
  })

  const cleanForm = useForm({
    resolver: yupResolver(cleanSchema),
    defaultValues: { remarks: '' },
  })

  const watchedAssignedHk = assignForm.watch('assignedHk')

  // FO Verification modal
  const [selectedRoomForVerify, setSelectedRoomForVerify] = useState(null)
  const [verifyRemarks, setVerifyRemarks] = useState('')

  const isSupervisorOrOwner = user.role === ROLES.SUPERVISOR || user.role === ROLES.OWNER
  const isFO = user.role === ROLES.FO || isSupervisorOrOwner

  const hkStaffList = users.filter((u) => u.role === ROLES.HK)

  const filteredRooms = rooms.filter((r) => {
    if (filterFloor !== 'all' && r.floor !== Number(filterFloor)) return false
    if (filterStatus !== 'all' && r.status !== filterStatus) return false
    return true
  })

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

  const handleAssign = (data) => {
    const isReassignment = Boolean(selectedRoomForAssign.assignedHkId && selectedRoomForAssign.assignedHkId !== data.assignedHk)
    assignRoomCleaning(selectedRoomForAssign.id, data.assignedHk, data.cleaningType, (data.reassignmentReason || '').trim())
    toast.success(
      isReassignment ? `Room ${selectedRoomForAssign.number} Reassigned` : `Room ${selectedRoomForAssign.number} Assigned`,
      `Cleaning type: ${CLEANING_TYPE_LABELS[data.cleaningType]}`
    )
    setSelectedRoomForAssign(null)
    assignForm.reset()
  }

  const handleSubmitCleaning = (data) => {
    submitRoomCleaning(selectedRoomForClean.id, {
      photos: [],
      remarks: data.remarks || '',
    })
    toast.success(`Room ${selectedRoomForClean.number} Submitted`, 'Submitted for Front Office verification.')
    setSelectedRoomForClean(null)
    cleanForm.reset()
  }

  const handleVerify = (isApproved) => {
    verifyRoomCleaning(selectedRoomForVerify.id, isApproved, verifyRemarks)
    toast.info(isApproved ? `Room ${selectedRoomForVerify.number} marked READY` : `Room ${selectedRoomForVerify.number} sent for recleaning`)
    setSelectedRoomForVerify(null)
    setVerifyRemarks('')
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <BedDouble className="w-7 h-7 text-primary" />
            Room & Housekeeping Management
          </h1>
          <p className="text-sm text-text-muted">
            Guest Checkout → Room Cleaning Assignment → HK Cleaning → FO Verification → Room Ready.
          </p>
        </div>

        {/* Cleaning types indicator */}
        <div className="hidden lg:flex items-center gap-2 bg-surface-muted p-2 rounded-xl border border-border text-xs">
          <span className="font-semibold text-text-primary">Cleaning Types:</span>
          <CommonBadge tone="info">Full Cleaning</CommonBadge>
          <CommonBadge tone="warning">Floor Cleaning</CommonBadge>
          <CommonBadge tone="violet">Full Change</CommonBadge>
        </div>
      </div>

      {/* Filter Toolbar with CommonSelect */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <CommonSelect
            value={filterFloor}
            onChange={(e) => setFilterFloor(e.target.value)}
            options={[
              { value: 'all', label: 'All Floors' },
              { value: '1', label: '1st Floor' },
              { value: '2', label: '2nd Floor' },
              { value: '3', label: '3rd Floor' },
              { value: '4', label: '4th Floor' },
            ]}
            className="w-32"
            selectClassName="py-1.5 text-xs"
          />

          <CommonSelect
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            options={[
              { value: 'all', label: 'All Room Statuses' },
              ...Object.entries(ROOM_STATUS).map(([k, val]) => ({
                value: val,
                label: ROOM_STATUS_LABELS[val],
              })),
            ]}
            className="w-48"
            selectClassName="py-1.5 text-xs"
          />
        </div>

        <div className="text-xs text-text-secondary">
          Showing <strong className="text-text-primary">{filteredRooms.length}</strong> rooms
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredRooms.map((room) => {
          const isAssignedToMe = room.assignedHkId === user.staffId
          const assignedStaff = users.find((u) => u.staffId === room.assignedHkId)

          return (
            <div
              key={room.id}
              className="bg-surface rounded-2xl border border-border p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-text-primary">
                      Room {room.number}
                    </span>
                    <span className="text-[10px] text-text-secondary bg-surface-muted px-2 py-0.5 rounded border border-border">
                      Fl {room.floor}
                    </span>
                  </div>
                  {getStatusBadge(room.status)}
                </div>

                <div className="text-xs text-text-secondary mb-3 font-medium">
                  {room.type} • {CLEANING_TYPE_LABELS[room.cleaningType] || 'Full Cleaning'}
                </div>

                {/* Workflow Status Box */}
                <div className="bg-surface-muted p-3 rounded-xl border border-border space-y-1.5 text-xs text-text-secondary mb-3">
                  <div className="flex items-center justify-between">
                    <span>Housekeeper:</span>
                    <strong className="text-text-primary">
                      {assignedStaff ? assignedStaff.name : 'Unassigned'}
                    </strong>
                  </div>

                  {room.cleaningRemarks && (
                    <div className="pt-1 text-[11px] italic">
                      <span className="font-semibold text-text-primary not-italic">HK Note: </span>
                      "{room.cleaningRemarks}"
                    </div>
                  )}

                  {room.verificationRemarks && (
                    <div className="pt-1 text-[11px] text-violet dark:text-violet-soft">
                      <span className="font-semibold not-italic">FO Note: </span>
                      "{room.verificationRemarks}"
                    </div>
                  )}
                </div>

                {/* Photos thumbnail preview */}
                {room.cleaningPhotos && room.cleaningPhotos.length > 0 && (
                  <div className="mb-3">
                    <div className="text-[10px] font-bold text-text-secondary uppercase mb-1">
                      Submitted Photos ({room.cleaningPhotos.length})
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {room.cleaningPhotos.map((url, i) => (
                        <img
                          key={i}
                          src={url}
                          alt="Cleaning proof"
                          className="w-12 h-12 rounded-lg object-cover border border-border shrink-0 cursor-pointer hover:opacity-90"
                          onClick={() => window.open(url, '_blank')}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons based on Role & Room Status */}
              <div className="pt-3 border-t border-border flex flex-col gap-2">
                {/* 1. Checkout (FO / Supervisor) */}
                {isFO && room.status === ROOM_STATUS.OCCUPIED && (
                  <CommonButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    className="text-amber-800 bg-amber-50 hover:bg-amber-100"
                    onClick={() => guestCheckout(room.id)}
                  >
                    Guest Checkout → Clean
                  </CommonButton>
                )}

                {/* 2. Assign Cleaning (Supervisor/Owner) */}
                {isSupervisorOrOwner &&
                  (room.status === ROOM_STATUS.CLEANING_PENDING || room.status === ROOM_STATUS.CHECKOUT_PENDING) && (
                    <CommonButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={() => {
                        setSelectedRoomForAssign(room)
                        assignForm.setValue('cleaningType', room.cleaningType || CLEANING_TYPES.FULL_CLEANING)
                      }}
                    >
                      Assign HK Staff
                    </CommonButton>
                  )}

                {/* 3. HK Start Cleaning */}
                {(isAssignedToMe || isSupervisorOrOwner) &&
                  (room.status === ROOM_STATUS.CLEANING_PENDING || room.status === ROOM_STATUS.RECLEAN_REQUIRED) && (
                    <CommonButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={() => updateRoomCleaningStatus(room.id, ROOM_STATUS.CLEANING_IN_PROGRESS)}
                    >
                      Start Cleaning
                    </CommonButton>
                  )}

                {/* 4. HK Submit Cleaning with Photos */}
                {(isAssignedToMe || isSupervisorOrOwner) &&
                  room.status === ROOM_STATUS.CLEANING_IN_PROGRESS && (
                    <CommonButton
                      variant="success"
                      size="sm"
                      fullWidth
                      icon={Upload}
                      onClick={() => {
                        setSelectedRoomForClean(room)
                        cleanForm.reset({ remarks: '' })
                      }}
                    >
                      Submit Cleaning Proof
                    </CommonButton>
                  )}

                {/* 5. FO Verification (Approve / Reject) */}
                {isFO && room.status === ROOM_STATUS.VERIFICATION_PENDING && (
                  <CommonButton
                    variant="soft"
                    size="sm"
                    fullWidth
                    icon={UserCheck}
                    className="bg-violet-soft text-violet hover:bg-violet/15 font-semibold"
                    onClick={() => {
                      setSelectedRoomForVerify(room)
                      setVerifyRemarks('')
                    }}
                  >
                    Verify Room
                  </CommonButton>
                )}

                {/* 6. Mark Ready room as Occupied (FO) */}
                {isFO && room.status === ROOM_STATUS.READY && (
                  <CommonButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => markRoomOccupied(room.id)}
                  >
                    Check In Guest (Occupied)
                  </CommonButton>
                )}

                {/* 7. Room Details & History Trigger (APK Feature) */}
                <button
                  type="button"
                  onClick={() => setSelectedRoomForDetails(room)}
                  className="flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold text-primary hover:text-primary-hover hover:underline transition-colors mt-0.5"
                >
                  <History className="w-3.5 h-3.5" />
                  View Details & History
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Modal: Assign Housekeeper with CommonModal */}
      <CommonModal
        open={Boolean(selectedRoomForAssign)}
        onClose={() => setSelectedRoomForAssign(null)}
        title={`Assign Cleaning: Room ${selectedRoomForAssign?.number}`}
        description={`${selectedRoomForAssign?.type} • Floor ${selectedRoomForAssign?.floor}`}
      >
        <form onSubmit={assignForm.handleSubmit(handleAssign)} noValidate className="space-y-4">
          <Controller
            name="cleaningType"
            control={assignForm.control}
            render={({ field }) => (
              <CommonSelect
                label="Cleaning Activity Type"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={assignForm.formState.errors.cleaningType?.message}
                options={[
                  { value: CLEANING_TYPES.FULL_CLEANING, label: 'Full Cleaning (Complete bedding, towels, amenities & bathroom)' },
                  { value: CLEANING_TYPES.FLOOR_CLEANING, label: 'Floor Cleaning (Sweep, mop, dusting)' },
                  { value: CLEANING_TYPES.FULL_CHANGE, label: 'Full Change (Bedding & Linen change only)' },
                ]}
              />
            )}
          />

          <Controller
            name="assignedHk"
            control={assignForm.control}
            render={({ field }) => (
              <CommonSelect
                label="Select Housekeeping Staff"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={assignForm.formState.errors.assignedHk?.message}
                placeholder="Choose Staff..."
                options={hkStaffList.map((hk) => ({
                  value: hk.staffId,
                  label: `${hk.name} (${hk.employeeId}) ${hk.availability === 'on_leave' ? '— [ON LEAVE]' : hk.availability === 'unavailable' ? '— [UNAVAILABLE]' : ''}`,
                }))}
              />
            )}
          />

          {Boolean(selectedRoomForAssign?.assignedHkId && selectedRoomForAssign.assignedHkId !== watchedAssignedHk) && (
            <div className="space-y-1.5 p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs">
              <label className="font-bold text-amber-800 dark:text-amber-400 block">
                Mandatory Reassignment Reason (APK Policy)
              </label>
              <Controller
                name="reassignmentReason"
                control={assignForm.control}
                render={({ field }) => (
                  <textarea
                    rows={2}
                    {...field}
                    placeholder="e.g. Current staff called in sick, priority VIP arrival on 2nd floor, shift turnover..."
                    className="w-full text-xs rounded border border-border bg-background p-2 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                )}
              />
              {assignForm.formState.errors.reassignmentReason && (
                <p className="text-xs text-error font-medium">{assignForm.formState.errors.reassignmentReason.message}</p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setSelectedRoomForAssign(null)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="primary"
            >
              Confirm Assignment
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      {/* Modal: HK Submit Cleaning with CommonModal */}
      <CommonModal
        open={Boolean(selectedRoomForClean)}
        onClose={() => setSelectedRoomForClean(null)}
        title={`Complete Room ${selectedRoomForClean?.number} Cleaning`}
        description={`Type: ${CLEANING_TYPE_LABELS[selectedRoomForClean?.cleaningType]}`}
      >
        <form onSubmit={cleanForm.handleSubmit(handleSubmitCleaning)} noValidate className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">
              Housekeeping Remarks
            </label>
            <Controller
              name="remarks"
              control={cleanForm.control}
              render={({ field }) => (
                <textarea
                  rows={2}
                  {...field}
                  placeholder="Linens replaced, bathroom descaled, tea amenities refilled..."
                  className="field-control"
                />
              )}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-text-primary block mb-1.5">
              Cleaning Checklist Verified
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs text-text">
              {['Bed Linen Changed', 'Bathroom Sanitized', 'Towels Replaced', 'Amenities Restocked'].map((item) => (
                <label key={item} className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted/50 px-3 py-2 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded border-border text-primary focus:ring-primary" />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setSelectedRoomForClean(null)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="success"
            >
              Submit for FO Verification
            </CommonButton>
          </div>
        </form>
      </CommonModal>

      {/* Modal: FO Verification with CommonModal */}
      <CommonModal
        open={Boolean(selectedRoomForVerify)}
        onClose={() => setSelectedRoomForVerify(null)}
        title={`Verify Room ${selectedRoomForVerify?.number}`}
        description="Front Office Quality & Cleanliness Inspection"
      >
        <div className="space-y-4">
          <div className="bg-surface-muted p-3.5 rounded-xl border border-border text-xs space-y-2">
            <div><span className="font-semibold text-text-primary">Cleaning Remarks:</span> {selectedRoomForVerify?.cleaningRemarks || 'None'}</div>
            {selectedRoomForVerify?.cleaningPhotos?.length > 0 && (
              <div>
                <span className="font-semibold block mb-1.5 text-text-primary">Attached Cleaning Photos:</span>
                <div className="flex gap-2 overflow-x-auto">
                  {selectedRoomForVerify.cleaningPhotos.map((p, idx) => (
                    <img key={idx} src={p} alt="Inspection" className="w-16 h-16 object-cover rounded-lg border border-border cursor-pointer" onClick={() => window.open(p, '_blank')} />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">
              FO Verification Remarks
            </label>
            <textarea
              rows={2}
              value={verifyRemarks}
              onChange={(e) => setVerifyRemarks(e.target.value)}
              placeholder="Passed inspection, amenities complete, room fresh..."
              className="field-control"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <CommonButton
              variant="secondary"
              onClick={() => setSelectedRoomForVerify(null)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              variant="danger"
              icon={XCircle}
              onClick={() => handleVerify(false)}
            >
              Reclean Required
            </CommonButton>
            <CommonButton
              variant="success"
              icon={CheckCircle2}
              onClick={() => handleVerify(true)}
            >
              Approve & Mark READY
            </CommonButton>
          </div>
        </div>
      </CommonModal>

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
    </div>
  )
}
