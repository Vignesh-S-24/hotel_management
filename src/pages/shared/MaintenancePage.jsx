import { useMemo, useState } from 'react'
import {
  Clock,
  CheckCircle2,
  RotateCcw,
  Plus,
  Building,
  Eye,
  PlayCircle,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import {
  useCreateMaintenance,
  useMaintenanceList,
  useStartMaintenance,
} from '../../hooks/maintenance/useMaintenanceHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useUsers } from '../../hooks/users/useUsersHooks'
import {
  MAINTENANCE_STATUS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_CATEGORIES,
  ROLES,
} from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import { useDebounce } from '../../hooks/useDebounce'
import CommonSearch from '../../components/common/CommonSearch'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import AddMaintenanceModal from './maintenance/AddMaintenanceModal'
import MaintenanceDetails from './maintenance/MaintenanceDetails'
import MaintenanceActionModal from './maintenance/MaintenanceActionModal'
import { canAssign, canComplete, canReview, canStart } from './maintenance/maintenanceUtils'

// API values for GET /maintenance?priority= / ?category=
const MAINTENANCE_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]
const MAINTENANCE_CATEGORY_OPTIONS = [
  { value: 'electrical', label: 'Electrical / EB' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'carpentry', label: 'Carpentry' },
  { value: 'hvac', label: 'AC / HVAC' },
  { value: 'appliance', label: 'Appliances & electronics' },
  { value: 'general', label: 'General / civil' },
]

export default function MaintenancePage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 400)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterRoomId, setFilterRoomId] = useState('')
  const [sort, setSort] = useState('createdAt:desc')
  const [sortBy, sortOrder] = sort.split(':')

  const withReset = (setter) => (value) => {
    setter(value)
    setPage(1)
  }
  const hasFilters = Boolean(searchTerm || filterStatus || filterPriority || filterCategory || filterRoomId)
  const clearFilters = () => {
    setSearchTerm('')
    setFilterStatus('')
    setFilterPriority('')
    setFilterCategory('')
    setFilterRoomId('')
    setPage(1)
  }

  const { data: maintRes, isLoading: isMaintLoading } = useMaintenanceList({
    page,
    limit: pageSize,
    sortBy,
    sortOrder,
    search: debouncedSearch,
    status: filterStatus,
    priority: filterPriority,
    category: filterCategory,
    roomId: filterRoomId,
  })
  const totalTickets = maintRes?.meta?.total ?? 0
  const { data: roomsRes } = useRooms()
  const createMaintMutation = useCreateMaintenance()
  const startMaintMutation = useStartMaintenance()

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
  const roomOptions = useMemo(
    () =>
      rooms
        .map((r) => ({ value: r.id, label: `Room ${r.number}` }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    [rooms],
  )
// Tabs: 'rooms', 'pending', 'completed'
  const [activeTab, setActiveTab] = useState('rooms')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedReq, setSelectedReq] = useState(null)
  // { mode: 'complete' | 'verify' | 'reopen', ticket }
  const [action, setAction] = useState(null)
  const isManager = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR
  const { data: usersRes } = useUsers({}, { enabled: isManager })
  const staffOptions = useMemo(() => {
    const raw = Array.isArray(usersRes?.data?.users)
      ? usersRes.data.users
      : Array.isArray(usersRes?.users)
        ? usersRes.users
        : Array.isArray(usersRes?.data)
          ? usersRes.data
          : Array.isArray(usersRes)
            ? usersRes
            : []
    return raw
  }, [usersRes])

  const openDetails = (m) => {
    setSelectedReq(m)
    setShowDetailModal(true)
  }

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

const CATEGORY_API_MAP = {
  'Electrical / EB': 'electrical',
  Plumbing: 'plumbing',
  Carpentry: 'carpentry',
  AC: 'hvac',
  'TV / Electronics': 'appliance',
  'Painting / Civil': 'general',
  'Housekeeping Equipment': 'appliance',
  Other: 'general',
}

  const handleCreate = async (data, targetType) => {
    try {
      const matchedRoom =
        targetType === 'room' ? rooms.find((r) => String(r.number) === String(data.roomNumber)) : null
      await createMaintMutation.mutateAsync({
        ...(matchedRoom ? { roomId: matchedRoom.id } : {}),
        ...(targetType === 'common' ? { location: data.commonArea } : {}),
        floor: Number(data.floor),
        category: CATEGORY_API_MAP[data.category] || 'general',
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



  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            Repair & Maintenance Management
          </h1>
        </div>

        {can(user, MODULES.MAINTENANCE, ACTIONS.CREATE) && (
          <CommonButton
            onClick={() => setShowAddModal(true)}
            icon={Plus}
            size="md"
          >
            Add New Maintenance
          </CommonButton>
        )}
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

      {/* Filters */}
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <CommonSearch
          value={searchTerm}
          onChange={withReset(setSearchTerm)}
          placeholder="Search maintenance tickets..."
          label="Search maintenance tickets"
          className="xl:max-w-xs xl:flex-1"
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:flex xl:items-center">
          <CommonSelect
            aria-label="Status"
            value={filterStatus}
            onChange={(e) => withReset(setFilterStatus)(e.target.value)}
            placeholder="All statuses"
            options={Object.values(MAINTENANCE_STATUS).map((v) => ({ value: v, label: MAINTENANCE_STATUS_LABELS[v] || v }))}
            className="xl:w-36"
          />
          <CommonSelect
            aria-label="Priority"
            value={filterPriority}
            onChange={(e) => withReset(setFilterPriority)(e.target.value)}
            placeholder="All priorities"
            options={MAINTENANCE_PRIORITY_OPTIONS}
            className="xl:w-36"
          />
          <CommonSelect
            aria-label="Category"
            value={filterCategory}
            onChange={(e) => withReset(setFilterCategory)(e.target.value)}
            placeholder="All categories"
            options={MAINTENANCE_CATEGORY_OPTIONS}
            className="xl:w-40"
          />
          <CommonSelect
            aria-label="Room"
            value={filterRoomId}
            onChange={(e) => withReset(setFilterRoomId)(e.target.value)}
            placeholder="All rooms"
            options={roomOptions}
            className="xl:w-32"
          />
          <CommonSelect
            aria-label="Sort tickets"
            value={sort}
            onChange={(e) => withReset(setSort)(e.target.value)}
            options={[
              { value: 'createdAt:desc', label: 'Newest first' },
              { value: 'createdAt:asc', label: 'Oldest first' },
              { value: 'priority:desc', label: 'Priority' },
              { value: 'updatedAt:desc', label: 'Recently updated' },
            ]}
            className="col-span-2 sm:col-span-1 xl:w-40"
          />
        </div>
        {hasFilters && (
          <CommonButton variant="ghost" size="sm" onClick={clearFilters} className="xl:ml-auto">
            Clear filters
          </CommonButton>
        )}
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
                header: 'Target',
                primary: true,
                render: (m) => (
                  <span className="block text-xs font-semibold text-text-primary">
                    {m.roomNumber ? `Room ${m.roomNumber}` : m.commonArea}
                  </span>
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
                        { label: 'View details', icon: Eye, onClick: () => openDetails(m) },
                        {
                          label: 'Assign staff',
                          icon: UserPlus,
                          hidden: !isManager || !canAssign(m),
                          onClick: () => setAction({ mode: 'assign', ticket: m }),
                        },
                        {
                          label: 'Start work',
                          icon: PlayCircle,
                          hidden: !canStart(m),
                          loading: startMaintMutation.isPending && startMaintMutation.variables?.id === m.id,
                          onClick: () => handleStartWork(m),
                        },
                        {
                          label: 'Mark completed',
                          icon: CheckCircle2,
                          tone: 'success',
                          hidden: !canComplete(m),
                          onClick: () => setAction({ mode: 'complete', ticket: m }),
                        },
                      ]}
                    />
                  </div>
                ),
              },
            ]}
            rows={openRequests}
            rowKey="id"
            onRowClick={openDetails}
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
                        { label: 'View details', icon: Eye, onClick: () => openDetails(m) },
                        {
                          label: 'Approve (verify)',
                          icon: CheckCircle2,
                          tone: 'success',
                          hidden: !isManager || !canReview(m),
                          onClick: () => setAction({ mode: 'verify', ticket: m }),
                        },
                        {
                          label: 'Reopen',
                          icon: RotateCcw,
                          tone: 'danger',
                          divider: true,
                          hidden: !isManager || !canReview(m),
                          onClick: () => setAction({ mode: 'reopen', ticket: m }),
                        },
                      ]}
                    />
                  </div>
                ),
              },
            ]}
            rows={completedRequests}
            rowKey="id"
            onRowClick={openDetails}
          />
        </div>
      )}

      {showDetailModal && selectedReq && (
        <MaintenanceDetails
          ticketId={selectedReq._id || selectedReq.id}
          onClose={() => {
            setShowDetailModal(false)
            setSelectedReq(null)
          }}
        />
      )}

      <MaintenanceActionModal mode={action?.mode} ticket={action?.ticket} staff={staffOptions} onClose={() => setAction(null)} />

      <AddMaintenanceModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        rooms={rooms}
        onCreate={handleCreate}
      />
    </div>
  )
}
