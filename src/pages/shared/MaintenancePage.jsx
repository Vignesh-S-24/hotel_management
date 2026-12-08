import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  RotateCcw,
  Plus,
  ShieldAlert,
  Camera,
  Layers,
  Building,
  Eye,
  History,
  User,
  Package,
  PlayCircle,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  useCompleteMaintenance,
  useCreateMaintenance,
  useMaintenanceList,
  useStartMaintenance,
  useVerifyMaintenance,
} from '../../hooks/maintenance/useMaintenanceHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import {
  MAINTENANCE_STATUS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_CATEGORIES,
  ROLES,
} from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonTable from '../../components/common/CommonTable'
import AddMaintenanceModal from './maintenance/AddMaintenanceModal'
import CompleteMaintenanceModal from './maintenance/CompleteMaintenanceModal'
import ReopenMaintenanceModal from './maintenance/ReopenMaintenanceModal'
import MaintenanceDetails from './maintenance/MaintenanceDetails'

export default function MaintenancePage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data: maintRes, isLoading: isMaintLoading } = useMaintenanceList({ page, limit: pageSize })
  const totalTickets = maintRes?.meta?.total ?? 0
  const { data: roomsRes } = useRooms()
  const createMaintMutation = useCreateMaintenance()
  const startMaintMutation = useStartMaintenance()
  const completeMaintMutation = useCompleteMaintenance()
  const verifyMaintMutation = useVerifyMaintenance()

  const maintenanceRequests = useMemo(() => {
    const raw = Array.isArray(maintRes?.data?.tickets)
      ? maintRes.data.tickets
      : Array.isArray(maintRes?.data)
        ? maintRes.data
        : Array.isArray(maintRes)
          ? maintRes
          : []
    return raw.map((m) => ({
      ...m,
      id: m._id || m.id,
      roomNumber: m.room?.roomNumber || m.roomNumber || '',
      floor: m.room?.floor ?? m.floor ?? '',
      commonArea: m.location || m.commonArea || '',
      reportedBy: m.reportedBy?.name || m.reportedBy || '—',
      assignedTo: m.assignedTo?.name || m.assignedTo || 'Unassigned',
    }))
  }, [maintRes])

  const rooms = useMemo(() => {
    const raw = Array.isArray(roomsRes?.data?.rooms)
      ? roomsRes.data.rooms
      : Array.isArray(roomsRes?.data)
        ? roomsRes.data
        : Array.isArray(roomsRes)
          ? roomsRes
          : []
    return raw.map((r) => ({
      ...r,
      id: r._id || r.id,
      number: r.roomNumber || r.number,
      type: r.roomType || r.type,
    }))
  }, [roomsRes])
// Tabs: 'rooms', 'pending', 'completed'
  const [activeTab, setActiveTab] = useState('rooms')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [showCompleteModal, setShowCompleteModal] = useState(false)
  const [showReopenModal, setShowReopenModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedReq, setSelectedReq] = useState(null)

  // Filter lists
  const openRequests = maintenanceRequests.filter(
    (m) =>
      m.status === MAINTENANCE_STATUS.PENDING ||
      m.status === MAINTENANCE_STATUS.ASSIGNED ||
      m.status === MAINTENANCE_STATUS.IN_PROGRESS ||
      m.status === MAINTENANCE_STATUS.REOPENED
  )

  const completedRequests = maintenanceRequests.filter(
    (m) => m.status === MAINTENANCE_STATUS.COMPLETED || m.status === MAINTENANCE_STATUS.VERIFIED
  )

  const roomsUnderMaintenance = maintenanceRequests.filter(
    (m) =>
      m.roomBlocked &&
      (m.status === MAINTENANCE_STATUS.PENDING ||
        m.status === MAINTENANCE_STATUS.ASSIGNED ||
        m.status === MAINTENANCE_STATUS.IN_PROGRESS ||
        m.status === MAINTENANCE_STATUS.REOPENED)
  )

  const handleCreate = async (data, targetType) => {
    try {
      const matchedRoom =
        targetType === 'room' ? rooms.find((r) => String(r.number) === String(data.roomNumber)) : null
      await createMaintMutation.mutateAsync({
        ...(matchedRoom ? { roomId: matchedRoom.id } : {}),
        ...(targetType === 'common' ? { location: data.commonArea } : {}),
        floor: Number(data.floor),
        category: data.category?.toLowerCase(),
        title: data.title,
        description: data.description,
        priority: data.priority?.toLowerCase(),
        roomBlocked: targetType === 'room' ? data.roomBlocked : false,
      })
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleStartWork = async (req) => {
    try {
      await startMaintMutation.mutateAsync({ id: req._id || req.id })
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleConfirmComplete = async (data) => {
    if (!selectedReq) return
    try {
      await completeMaintMutation.mutateAsync({
        id: selectedReq._id || selectedReq.id,
        data: {
          resolutionNotes: data.workDoneRemarks,
          materialsUsed: data.materialsUsed,
        },
      })
      setSelectedReq(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleVerify = async (req) => {
    try {
      await verifyMaintMutation.mutateAsync({
        id: req._id || req.id,
        data: { approved: true },
      })
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleConfirmReopen = async (data) => {
    if (!selectedReq) return
    try {
      await verifyMaintMutation.mutateAsync({
        id: selectedReq._id || selectedReq.id,
        data: { approved: false, notes: data.reopenReason },
      })
      setSelectedReq(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            Repair & Maintenance Management
          </h1>
        </div>

        <CommonButton
          onClick={() => setShowAddModal(true)}
          icon={Plus}
          size="md"
        >
          Add New Maintenance
        </CommonButton>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="text-xs text-text-secondary font-medium">Under Maintenance</div>
          <div className="text-xl sm:text-2xl font-black text-rose-600 mt-1">{roomsUnderMaintenance.length}</div>
          <span className="text-[11px] text-text-secondary">Rooms blocked from booking</span>
        </div>

        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="text-xs text-text-secondary font-medium">Pending Requests</div>
          <div className="text-xl sm:text-2xl font-black text-amber-600 mt-1">{openRequests.length}</div>
          <span className="text-[11px] text-text-secondary">Active repairs & assigned</span>
        </div>

        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="text-xs text-text-secondary font-medium">Completed & Verified</div>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">{completedRequests.length}</div>
          <span className="text-[11px] text-text-secondary">Total closed work orders</span>
        </div>

        <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <div className="text-xs text-text-secondary font-medium">Categories Tracked</div>
          <div className="text-xl sm:text-2xl font-black text-primary mt-1">{MAINTENANCE_CATEGORIES.length}</div>
          <span className="text-[11px] text-text-secondary">EB, Plumbing, AC & Civil</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <CommonButton
          variant={activeTab === 'rooms' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Building}
          onClick={() => setActiveTab('rooms')}
        >
          1. Maintenance Rooms ({roomsUnderMaintenance.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'pending' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={Clock}
          onClick={() => setActiveTab('pending')}
        >
          2. Maintenance Pending ({openRequests.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'completed' ? 'primary' : 'secondary'}
          size="md"
          className="text-xs"
          icon={CheckCircle2}
          onClick={() => setActiveTab('completed')}
        >
          3. Maintenance Completed ({completedRequests.length})
        </CommonButton>
      </div>

      {/* Tab 1: Maintenance Rooms */}
      {activeTab === 'rooms' && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
              <h2 className="text-sm font-bold text-text-primary">Rooms under maintenance</h2>
            </div>
            <span className="text-xs text-text-secondary">Live Room Blocked tracking</span>
          </div>

          <CommonTable
            loading={isMaintLoading}
            pagination={{
              page,
              pageSize,
              total: totalTickets,
              onPageChange: setPage,
              onPageSizeChange: (size) => {
                setPageSize(size)
                setPage(1)
              },
            }}
            columns={[
              {
                key: 'target',
                header: 'Location / Room',
                primary: true,
                render: (m) => (
                  <div>
                    <span className="font-bold text-text-primary">
                      {m.roomNumber ? `Room ${m.roomNumber}` : m.commonArea}
                    </span>
                    <span className="block text-[11px] text-text-secondary">Floor {m.floor}</span>
                  </div>
                ),
              },
              {
                key: 'category',
                header: 'Category',
                render: (m) => (
                  <span className="px-2 py-0.5 rounded bg-surface-muted border border-border text-[11px]">
                    {m.category}
                  </span>
                ),
              },
              {
                key: 'title',
                header: 'Issue Summary',
                render: (m) => (
                  <div>
                    <span className="font-semibold text-text-primary text-xs">{m.title}</span>
                    <p className="text-[11px] text-text-secondary line-clamp-1">{m.description}</p>
                  </div>
                ),
              },
              {
                key: 'priority',
                header: 'Priority',
                render: (m) => (
                  <CommonBadge
                    tone={m.priority === 'urgent' || m.priority === 'critical' ? 'error' : m.priority === 'high' ? 'warning' : 'neutral'}
                  >
                    {m.priority?.toUpperCase()}
                  </CommonBadge>
                ),
              },
              {
                key: 'blocked',
                header: 'Room Status',
                render: (m) =>
                  m.roomBlocked ? (
                    <CommonBadge tone="error" dot>ROOM BLOCKED</CommonBadge>
                  ) : (
                    <CommonBadge tone="neutral">Accessible</CommonBadge>
                  ),
              },
              {
                key: 'status',
                header: 'Repair Status',
                render: (m) => (
                  <CommonBadge tone={m.status === 'in_progress' ? 'info' : 'warning'}>
                    {MAINTENANCE_STATUS_LABELS[m.status] || m.status}
                  </CommonBadge>
                ),
              },
            ]}
            rows={roomsUnderMaintenance}
            rowKey="id"
          />
        </div>
      )}

      {/* Tab 2: Maintenance Pending */}
      {activeTab === 'pending' && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-bold text-text-primary">All Active & Pending Maintenance Work Orders</h2>
            <span className="text-xs text-text-secondary">Assigned & In-Progress tasks</span>
          </div>

          <CommonTable
            loading={isMaintLoading}
            pagination={{
              page,
              pageSize,
              total: totalTickets,
              onPageChange: setPage,
              onPageSizeChange: (size) => {
                setPageSize(size)
                setPage(1)
              },
            }}
            columns={[
              {
                key: 'id',
                header: 'ID & Target',
                primary: true,
                render: (m) => (
                  <div>
                    <span className="font-mono text-xs font-bold text-primary">#{m.id}</span>
                    <span className="block text-xs font-semibold text-text-primary">
                      {m.roomNumber ? `Room ${m.roomNumber}` : m.commonArea}
                    </span>
                  </div>
                ),
              },
              {
                key: 'details',
                header: 'Category & Issue',
                render: (m) => (
                  <div>
                    <span className="font-bold text-text-primary text-xs">{m.title}</span>
                    <span className="block text-[11px] text-text-secondary">{m.category} • Assigned: {m.assignedTo}</span>
                  </div>
                ),
              },
              {
                key: 'priority',
                header: 'Priority',
                render: (m) => (
                  <CommonBadge tone={m.priority === 'urgent' ? 'error' : m.priority === 'high' ? 'warning' : 'neutral'}>
                    {m.priority?.toUpperCase()}
                  </CommonBadge>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (m) => (
                  <CommonBadge tone={m.status === 'in_progress' ? 'info' : m.status === 'reopened' ? 'error' : 'warning'} dot>
                    {MAINTENANCE_STATUS_LABELS[m.status]}
                  </CommonBadge>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                className: 'text-right',
                render: (m) => (
                  <div className="flex justify-end">
                    <CommonActionMenu
                      label={`Actions for ${m.title}`}
                      items={[
                        {
                          label: 'View details',
                          icon: Eye,
                          onClick: () => {
                            setSelectedReq(m)
                            setShowDetailModal(true)
                          },
                        },
                        {
                          label: 'Start work',
                          icon: PlayCircle,
                          hidden: m.status === 'in_progress',
                          loading: startMaintMutation.isPending && startMaintMutation.variables?.id === m.id,
                          onClick: () => handleStartWork(m),
                        },
                        {
                          label: 'Mark completed',
                          icon: CheckCircle2,
                          tone: 'success',
                          onClick: () => {
                            setSelectedReq(m)
                            setShowCompleteModal(true)
                          },
                        },
                      ]}
                    />
                  </div>
                ),
              },
            ]}
            rows={openRequests}
            rowKey="id"
          />
        </div>
      )}

      {/* Tab 3: Maintenance Completed */}
      {activeTab === 'completed' && (
        <div className="space-y-3">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-bold text-text-primary">Completed Work Orders & Audit History</h2>
            <span className="text-xs text-text-secondary">Verified or Awaiting Supervisor Review</span>
          </div>

          <CommonTable
            loading={isMaintLoading}
            pagination={{
              page,
              pageSize,
              total: totalTickets,
              onPageChange: setPage,
              onPageSizeChange: (size) => {
                setPageSize(size)
                setPage(1)
              },
            }}
            columns={[
              {
                key: 'id',
                header: 'ID & Location',
                primary: true,
                render: (m) => (
                  <div>
                    <span className="font-mono text-xs font-bold text-text-secondary">#{m.id}</span>
                    <span className="block font-bold text-text-primary text-xs">
                      {m.roomNumber ? `Room ${m.roomNumber}` : m.commonArea}
                    </span>
                  </div>
                ),
              },
              {
                key: 'work',
                header: 'Work Details & Remarks',
                render: (m) => (
                  <div>
                    <span className="font-bold text-text-primary text-xs">{m.title}</span>
                    <p className="text-[11px] text-text-secondary italic">"{m.workDoneRemarks || 'Repairs completed.'}"</p>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Verification',
                render: (m) => (
                  <CommonBadge tone={m.status === 'verified' ? 'success' : 'violet'}>
                    {m.status === 'verified' ? 'Verified Approved' : 'Verification Pending'}
                  </CommonBadge>
                ),
              },
              {
                key: 'actions',
                header: 'Supervisor Review',
                className: 'text-right',
                render: (m) => (
                  <div className="flex justify-end">
                    <CommonActionMenu
                      label={`Actions for ${m.title}`}
                      items={[
                        {
                          label: 'View details',
                          icon: Eye,
                          onClick: () => {
                            setSelectedReq(m)
                            setShowDetailModal(true)
                          },
                        },
                        {
                          label: 'Approve (verify)',
                          icon: CheckCircle2,
                          tone: 'success',
                          hidden: m.status === 'verified' || !(user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR),
                          loading: verifyMaintMutation.isPending && verifyMaintMutation.variables?.id === m.id,
                          onClick: () => handleVerify(m),
                        },
                        {
                          label: 'Reopen',
                          icon: RotateCcw,
                          tone: 'danger',
                          divider: true,
                          onClick: () => {
                            setSelectedReq(m)
                            setShowReopenModal(true)
                          },
                        },
                      ]}
                    />
                  </div>
                ),
              },
            ]}
            rows={completedRequests}
            rowKey="id"
          />
        </div>
      )}

      <MaintenanceDetails
        ticket={showDetailModal ? selectedReq : null}
        onClose={() => {
          setShowDetailModal(false)
          setSelectedReq(null)
        }}
      />

      <AddMaintenanceModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        rooms={rooms}
        onCreate={handleCreate}
      />

      {/* Detail & History Drawer (APK: RepairDetailScreen) */}
      {showDetailModal && selectedReq && (
        <CommonDrawer
          open={showDetailModal}
          onClose={() => setShowDetailModal(false)}
          title={`Repair Order #${selectedReq.id}: ${selectedReq.title}`}
          description={`${selectedReq.roomNumber ? `Room ${selectedReq.roomNumber}` : selectedReq.commonArea} · ${selectedReq.category}`}
          width="sm:max-w-lg"
          footer={
            <CommonButton
              variant="secondary"
              onClick={() => setShowDetailModal(false)}
            >
              Close
            </CommonButton>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Current Status</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {MAINTENANCE_STATUS_LABELS[selectedReq.status] || selectedReq.status}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Priority</span>
                <span className="font-bold text-text-primary mt-0.5 block uppercase">
                  {selectedReq.priority || 'Normal'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Technician</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {selectedReq.assignedTo || 'Plumber Murali'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Room Blocked</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {selectedReq.roomBlocked ? '⚠️ Yes (Out of Order)' : 'No (Occupied fix)'}
                </span>
              </div>
            </div>

            {/* Description & Cause */}
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide">
                Issue Description
              </span>
              <p className="text-text-secondary leading-relaxed">
                {selectedReq.description || 'No detailed defect description provided.'}
              </p>
            </div>

            {/* Work Done / Resolution Notes */}
            {selectedReq.workDoneRemarks && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                <span className="font-bold text-emerald-800 dark:text-emerald-400 block text-[11px] uppercase tracking-wide">
                  Resolution & Parts Replaced
                </span>
                <p className="text-text-secondary italic">
                  &quot;{selectedReq.workDoneRemarks}&quot;
                </p>
              </div>
            )}

            {/* Progress & Verification Timeline */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Work Order History & Timeline
              </h4>
              <div className="space-y-2 border-l-2 border-primary/30 pl-3 ml-1.5">
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-text-primary flex items-center justify-between">
                    <span>Complaint Logged</span>
                    <span className="text-[10px] text-text-secondary font-normal">
                      {selectedReq.reportedAt ? new Date(selectedReq.reportedAt).toLocaleDateString() : 'Initial'}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary">
                    Logged by staff with priority: {selectedReq.priority || 'Normal'}
                  </p>
                </div>

                {selectedReq.status !== 'reported' && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-text-primary flex items-center justify-between">
                      <span>Work In Progress</span>
                      <span className="text-[10px] text-text-secondary font-normal">On site</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Technician {selectedReq.assignedTo || 'Murali'} started repair inspection.
                    </p>
                  </div>
                )}

                {(selectedReq.status === 'completed' || selectedReq.status === 'verified') && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 flex items-center justify-between">
                      <span>Repairs Finished</span>
                      <span className="text-[10px] text-text-secondary font-normal">Complete</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Work completed. Ready for supervisor inspection.
                    </p>
                  </div>
                )}

                {selectedReq.status === 'verified' && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 flex items-center justify-between">
                      <span>Supervisor Verified</span>
                      <span className="text-[10px] text-text-secondary font-normal">Verified</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Inspected by supervisor. Work order closed.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CommonDrawer>
      )}

      <CompleteMaintenanceModal
        open={showCompleteModal}
        req={selectedReq}
        onClose={() => setShowCompleteModal(false)}
        onConfirmComplete={handleConfirmComplete}
      />

      {/* Detail & History Drawer (APK: RepairDetailScreen) */}
      {showDetailModal && selectedReq && (
        <CommonDrawer
          open={showDetailModal}
          onClose={() => setShowDetailModal(false)}
          title={`Repair Order #${selectedReq.id}: ${selectedReq.title}`}
          description={`${selectedReq.roomNumber ? `Room ${selectedReq.roomNumber}` : selectedReq.commonArea} · ${selectedReq.category}`}
          width="sm:max-w-lg"
          footer={
            <CommonButton
              variant="secondary"
              onClick={() => setShowDetailModal(false)}
            >
              Close
            </CommonButton>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Current Status</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {MAINTENANCE_STATUS_LABELS[selectedReq.status] || selectedReq.status}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Priority</span>
                <span className="font-bold text-text-primary mt-0.5 block uppercase">
                  {selectedReq.priority || 'Normal'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Technician</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {selectedReq.assignedTo || 'Plumber Murali'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Room Blocked</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {selectedReq.roomBlocked ? '⚠️ Yes (Out of Order)' : 'No (Occupied fix)'}
                </span>
              </div>
            </div>

            {/* Description & Cause */}
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide">
                Issue Description
              </span>
              <p className="text-text-secondary leading-relaxed">
                {selectedReq.description || 'No detailed defect description provided.'}
              </p>
            </div>

            {/* Work Done / Resolution Notes */}
            {selectedReq.workDoneRemarks && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                <span className="font-bold text-emerald-800 dark:text-emerald-400 block text-[11px] uppercase tracking-wide">
                  Resolution & Parts Replaced
                </span>
                <p className="text-text-secondary italic">
                  &quot;{selectedReq.workDoneRemarks}&quot;
                </p>
              </div>
            )}

            {/* Progress & Verification Timeline */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Work Order History & Timeline
              </h4>
              <div className="space-y-2 border-l-2 border-primary/30 pl-3 ml-1.5">
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-text-primary flex items-center justify-between">
                    <span>Complaint Logged</span>
                    <span className="text-[10px] text-text-secondary font-normal">
                      {selectedReq.reportedAt ? new Date(selectedReq.reportedAt).toLocaleDateString() : 'Initial'}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary">
                    Logged by staff with priority: {selectedReq.priority || 'Normal'}
                  </p>
                </div>

                {selectedReq.status !== 'reported' && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-text-primary flex items-center justify-between">
                      <span>Work In Progress</span>
                      <span className="text-[10px] text-text-secondary font-normal">On site</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Technician {selectedReq.assignedTo || 'Murali'} started repair inspection.
                    </p>
                  </div>
                )}

                {(selectedReq.status === 'completed' || selectedReq.status === 'verified') && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 flex items-center justify-between">
                      <span>Repairs Finished</span>
                      <span className="text-[10px] text-text-secondary font-normal">Complete</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Work completed. Ready for supervisor inspection.
                    </p>
                  </div>
                )}

                {selectedReq.status === 'verified' && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 flex items-center justify-between">
                      <span>Supervisor Verified</span>
                      <span className="text-[10px] text-text-secondary font-normal">Verified</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Inspected by supervisor. Work order closed.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CommonDrawer>
      )}

      <ReopenMaintenanceModal
        open={showReopenModal}
        req={selectedReq}
        onClose={() => setShowReopenModal(false)}
        onConfirmReopen={handleConfirmReopen}
      />

      {/* Detail & History Drawer (APK: RepairDetailScreen) */}
      {showDetailModal && selectedReq && (
        <CommonDrawer
          open={showDetailModal}
          onClose={() => setShowDetailModal(false)}
          title={`Repair Order #${selectedReq.id}: ${selectedReq.title}`}
          description={`${selectedReq.roomNumber ? `Room ${selectedReq.roomNumber}` : selectedReq.commonArea} · ${selectedReq.category}`}
          width="sm:max-w-lg"
          footer={
            <CommonButton
              variant="secondary"
              onClick={() => setShowDetailModal(false)}
            >
              Close
            </CommonButton>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Current Status</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {MAINTENANCE_STATUS_LABELS[selectedReq.status] || selectedReq.status}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Priority</span>
                <span className="font-bold text-text-primary mt-0.5 block uppercase">
                  {selectedReq.priority || 'Normal'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Technician</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {selectedReq.assignedTo || 'Plumber Murali'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Room Blocked</span>
                <span className="font-bold text-text-primary mt-0.5 block">
                  {selectedReq.roomBlocked ? '⚠️ Yes (Out of Order)' : 'No (Occupied fix)'}
                </span>
              </div>
            </div>

            {/* Description & Cause */}
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide">
                Issue Description
              </span>
              <p className="text-text-secondary leading-relaxed">
                {selectedReq.description || 'No detailed defect description provided.'}
              </p>
            </div>

            {/* Work Done / Resolution Notes */}
            {selectedReq.workDoneRemarks && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                <span className="font-bold text-emerald-800 dark:text-emerald-400 block text-[11px] uppercase tracking-wide">
                  Resolution & Parts Replaced
                </span>
                <p className="text-text-secondary italic">
                  &quot;{selectedReq.workDoneRemarks}&quot;
                </p>
              </div>
            )}

            {/* Progress & Verification Timeline */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Work Order History & Timeline
              </h4>
              <div className="space-y-2 border-l-2 border-primary/30 pl-3 ml-1.5">
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-text-primary flex items-center justify-between">
                    <span>Complaint Logged</span>
                    <span className="text-[10px] text-text-secondary font-normal">
                      {selectedReq.reportedAt ? new Date(selectedReq.reportedAt).toLocaleDateString() : 'Initial'}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary">
                    Logged by staff with priority: {selectedReq.priority || 'Normal'}
                  </p>
                </div>

                {selectedReq.status !== 'reported' && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-text-primary flex items-center justify-between">
                      <span>Work In Progress</span>
                      <span className="text-[10px] text-text-secondary font-normal">On site</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Technician {selectedReq.assignedTo || 'Murali'} started repair inspection.
                    </p>
                  </div>
                )}

                {(selectedReq.status === 'completed' || selectedReq.status === 'verified') && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 flex items-center justify-between">
                      <span>Repairs Finished</span>
                      <span className="text-[10px] text-text-secondary font-normal">Complete</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Work completed. Ready for supervisor inspection.
                    </p>
                  </div>
                )}

                {selectedReq.status === 'verified' && (
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 flex items-center justify-between">
                      <span>Supervisor Verified</span>
                      <span className="text-[10px] text-text-secondary font-normal">Verified</span>
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      Inspected by supervisor. Work order closed.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CommonDrawer>
      )}
    </div>
  )
}
