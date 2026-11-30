import { useState } from 'react'
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  AlertOctagon,
  BedDouble,
  UserCheck,
  ArrowRightLeft,
  FileText,
  Plus,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import { ROOM_STATUS, ROLES } from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonTable from '../../components/common/CommonTable'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import { useToast } from '../../components/common/CommonToast'

export default function RoomVerificationPage() {
  const { user } = useAuth()
  const { rooms, verifyRoomCleaning, shiftHandovers = [], recordShiftHandover } = useData()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState('verification') // 'verification' | 'handover'
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')

  // Shift handover modal state
  const [showHandoverModal, setShowHandoverModal] = useState(false)
  const [incomingStaff, setIncomingStaff] = useState('Kavya Nair')
  const [shiftType, setShiftType] = useState('Morning to Evening')
  const [pendingCheckouts, setPendingCheckouts] = useState('0')
  const [openComplaints, setOpenComplaints] = useState('0')
  const [handoverNotes, setHandoverNotes] = useState('')

  const handleCreateHandover = (e) => {
    e.preventDefault()
    recordShiftHandover({
      outgoingStaff: user?.name || 'Priya Sharma (FO)',
      incomingStaff,
      shift: shiftType,
      pendingCheckouts,
      openComplaints,
      handoverNotes,
    })
    toast.success('Front Desk Handover Logged', `Shift notes handed over to ${incomingStaff}.`)
    setShowHandoverModal(false)
    setHandoverNotes('')
  }

  // Rooms waiting for FO inspection (Section 6 & 19)
  const pendingInspectionRooms = (rooms || []).filter(
    (r) => r.status === ROOM_STATUS.INSPECTION_PENDING
  )

  const otherRooms = (rooms || []).filter(
    (r) => r.status !== ROOM_STATUS.INSPECTION_PENDING
  )

  const handleApprove = (room) => {
    verifyRoomCleaning(room.id, true, `Approved by FO ${user?.name || 'Ananya'}. Room ready for check-in.`)
    toast.success('Room Verified READY', `Room ${room.number} is now AVAILABLE for guest occupancy!`)
  }

  const handleOpenReject = (room) => {
    setSelectedRoom(room)
    setRejectionReason('')
    setRejectModalOpen(true)
  }

  const handleConfirmReject = (e) => {
    e.preventDefault()
    if (!selectedRoom || !rejectionReason.trim()) {
      toast.error('Rejection Reason Mandatory', 'Please provide detailed defect notes for the HK team.')
      return
    }

    verifyRoomCleaning(selectedRoom.id, false, rejectionReason)
    toast.warning('Reclean Requested', `Room ${selectedRoom.number} marked as RE_CLEANING_REQUIRED. HK notified.`)
    setRejectModalOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-primary" />
            Front Office Room Verification & Shift Handover
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            Level-2 room inspection: Physical audit of cleaned suites, guest readiness, and reception duty handover logs.
          </p>
        </div>

        {activeTab === 'handover' && (
          <CommonButton
            onClick={() => setShowHandoverModal(true)}
            icon={Plus}
            size="md"
          >
            Log Shift Handover
          </CommonButton>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('verification')}
          className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
            activeTab === 'verification'
              ? 'bg-primary text-primary-foreground'
              : 'bg-surface text-text-secondary hover:bg-surface-muted'
          }`}
        >
          <BedDouble className="w-4 h-4" />
          Room Verifications ({pendingInspectionRooms.length})
        </button>

        <button
          onClick={() => setActiveTab('handover')}
          className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
            activeTab === 'handover'
              ? 'bg-primary text-primary-foreground'
              : 'bg-surface text-text-secondary hover:bg-surface-muted'
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          Shift Handovers ({shiftHandovers.length})
        </button>
      </div>

      {activeTab === 'verification' ? (
        <>
          {/* Verification Queue (INSPECTION_PENDING) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-text-primary uppercase tracking-wider">
            Verification Queue ({pendingInspectionRooms.length} Pending Approval)
          </h2>
          <CommonBadge tone={pendingInspectionRooms.length > 0 ? 'warning' : 'success'}>
            {pendingInspectionRooms.length > 0 ? 'Action Required' : 'All Rooms Verified'}
          </CommonBadge>
        </div>

        {pendingInspectionRooms.length === 0 ? (
          <div className="bg-surface rounded-lg border border-dashed border-border p-8 text-center text-xs text-text-secondary">
            No rooms currently pending FO physical inspection. All completed rooms are verified and ready.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingInspectionRooms.map((room) => (
              <div
                key={room.id}
                className="bg-surface rounded-xl border border-primary/30 shadow-md p-4 space-y-3 relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs uppercase font-bold text-primary">Inspection Pending</span>
                    <h3 className="text-lg font-black text-text-primary">
                      Room {room.number} · {room.type}
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Cleaned by: <strong className="text-text-primary">{room.assignedHkName || 'Murugan Velu'}</strong>
                    </p>
                  </div>
                  <CommonBadge tone="violet" dot>Level 2 Verification</CommonBadge>
                </div>

                {/* Proof Photos */}
                <div>
                  <span className="text-[11px] font-semibold text-text-secondary block mb-1">
                    Housekeeper Photo Proof:
                  </span>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {(room.cleaningPhotos && room.cleaningPhotos.length > 0
                      ? room.cleaningPhotos
                      : ['https://images.unsplash.com/photo-1590490360182-c33d57733427?w=500']
                    ).map((p, idx) => (
                      <img
                        key={idx}
                        src={p}
                        alt="Cleaning proof"
                        className="w-16 h-16 object-cover rounded-lg border border-border"
                      />
                    ))}
                  </div>
                </div>

                {room.cleaningRemarks && (
                  <p className="text-xs text-text-secondary bg-surface-muted p-2 rounded italic">
                    "{room.cleaningRemarks}"
                  </p>
                )}

                {/* Approval & Rejection Actions (Section 19: FO Responsibility) */}
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <CommonButton
                    onClick={() => handleApprove(room)}
                    variant="success"
                    size="sm"
                    icon={CheckCircle}
                    className="flex-1"
                  >
                    Approve Room (READY)
                  </CommonButton>

                  <CommonButton
                    onClick={() => handleOpenReject(room)}
                    variant="danger"
                    size="sm"
                    icon={XCircle}
                    className="flex-1"
                  >
                    Reject (Reclean)
                  </CommonButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reclean & Other Room Status Board with CommonTable */}
      <div className="mt-6">
        <CommonTable
          columns={[
            {
              key: 'number',
              header: 'Room',
              primary: true,
              render: (r) => <span className="font-bold text-text-primary">Room {r.number}</span>,
            },
            {
              key: 'type',
              header: 'Type & Floor',
              render: (r) => `${r.type} · Floor ${r.floor}`,
            },
            {
              key: 'status',
              header: 'Current Status',
              render: (r) => (
                <CommonBadge
                  tone={
                    r.status === ROOM_STATUS.READY || r.status === ROOM_STATUS.AVAILABLE
                      ? 'success'
                      : r.status === ROOM_STATUS.RE_CLEANING_REQUIRED
                      ? 'error'
                      : r.status === ROOM_STATUS.INSPECTION_PENDING
                      ? 'violet'
                      : 'neutral'
                  }
                >
                  {r.status.toUpperCase()}
                </CommonBadge>
              ),
            },
            {
              key: 'assignedHkName',
              header: 'Assigned HK',
              render: (r) => r.assignedHkName || '—',
            },
            {
              key: 'verificationRemarks',
              header: 'Verification Notes',
              render: (r) => <span className="italic">{r.verificationRemarks || '—'}</span>,
            },
          ]}
          rows={rooms || []}
        />
      </div>
      </>
      ) : (
        /* Front Desk Shift Handover History Tab (Section 19 / APK Feature) */
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2 mb-1">
              <ArrowRightLeft className="w-4 h-4 text-primary" />
              Front Desk Shift Turnover Logs
            </h2>
            <p className="text-xs text-text-secondary">
              Seamless communication across reception shifts for Thai Residency. View pending guest arrivals, delayed checkouts, and customer requests.
            </p>
          </div>

          {shiftHandovers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-xs text-text-secondary">
              No shift handover entries logged yet. Click &quot;Log Shift Handover&quot; to submit turnover notes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shiftHandovers.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-border bg-surface p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-primary">Shift Turnover</span>
                      <h3 className="text-sm font-bold text-text-primary">{h.shift}</h3>
                      <p className="text-xs text-text-secondary">
                        From: <strong className="text-text-primary">{h.outgoingStaff}</strong> → To: <strong className="text-text-primary">{h.incomingStaff}</strong>
                      </p>
                    </div>
                    <span className="text-[10px] text-text-secondary bg-surface-muted px-2 py-0.5 rounded border border-border">
                      {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded bg-surface-muted border border-border">
                      <span className="text-[10px] text-text-secondary block">Pending Checkouts</span>
                      <span className="font-bold text-text-primary">{h.pendingCheckouts}</span>
                    </div>
                    <div className="p-2 rounded bg-surface-muted border border-border">
                      <span className="text-[10px] text-text-secondary block">Open Complaints</span>
                      <span className="font-bold text-text-primary">{h.openComplaints}</span>
                    </div>
                  </div>

                  {h.handoverNotes && (
                    <div className="p-2.5 rounded bg-surface-muted border border-border/70 text-xs italic text-text-secondary">
                      &quot;{h.handoverNotes}&quot;
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Handover Modal */}
      {showHandoverModal && (
        <CommonModal
          open={showHandoverModal}
          onClose={() => setShowHandoverModal(false)}
          title="Log Front Desk Shift Handover"
          footer={
            <>
              <CommonButton
                variant="secondary"
                size="md"
                onClick={() => setShowHandoverModal(false)}
              >
                Cancel
              </CommonButton>
              <CommonButton
                type="submit"
                form="shift-handover-form"
                variant="primary"
                size="md"
              >
                Save Handover Log
              </CommonButton>
            </>
          }
        >
          <form id="shift-handover-form" onSubmit={handleCreateHandover} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <CommonSelect
                label="Shift Direction"
                value={shiftType}
                onChange={(e) => setShiftType(e.target.value)}
                options={[
                  { value: 'Morning to Evening', label: 'Morning → Evening' },
                  { value: 'Evening to Night', label: 'Evening → Night' },
                  { value: 'Night to Morning', label: 'Night → Morning' },
                ]}
              />

              <CommonInput
                label="Receiving Staff (Incoming FO)"
                value={incomingStaff}
                onChange={(e) => setIncomingStaff(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <CommonInput
                label="Pending Checkouts"
                type="number"
                value={pendingCheckouts}
                onChange={(e) => setPendingCheckouts(e.target.value)}
              />
              <CommonInput
                label="Open Guest Complaints"
                type="number"
                value={openComplaints}
                onChange={(e) => setOpenComplaints(e.target.value)}
              />
            </div>

            <CommonInput
              label="Key Turnover Notes & Follow-ups"
              multiline
              rows={3}
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              placeholder="e.g. Room 204 requested late checkout at 14:00, VIP airport pickup arriving at 17:30..."
            />
          </form>
        </CommonModal>
      )}

      {/* Rejection Modal with Mandatory Reason */}
      {rejectModalOpen && selectedRoom && (
        <CommonModal
          open={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title={`Reject Cleaning: Room ${selectedRoom.number}`}
          footer={
            <>
              <CommonButton
                variant="secondary"
                size="md"
                onClick={() => setRejectModalOpen(false)}
              >
                Cancel
              </CommonButton>
              <CommonButton
                type="submit"
                form="reject-room-form"
                variant="danger"
                size="md"
              >
                Confirm Rejection & Dispatch Re-cleaning
              </CommonButton>
            </>
          }
        >
          <form id="reject-room-form" onSubmit={handleConfirmReject} className="space-y-4">
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-400">
              <p className="font-bold">Rejection Rule (Section 19):</p>
              <p>Rejection reason is mandatory. Room status will automatically transition to <strong>RE_CLEANING_REQUIRED</strong> and a rework task will be created for the assigned housekeeper.</p>
            </div>

            <CommonInput
              label="Mandatory Rejection Reason & Inspection Defect Notes"
              required
              multiline
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Water marks on bathroom mirror, towel set missing from rack, under-bed dust found..."
            />
          </form>
        </CommonModal>
      )}
    </div>
  )
}
