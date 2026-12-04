import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import {
  Wrench,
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
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import {
  MAINTENANCE_STATUS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_AREAS,
  ROLES,
} from '../../utils/constants'
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'

export default function MaintenancePage() {
  const { user } = useAuth()
  const {
    maintenanceRequests = [],
    rooms = [],
    addMaintenanceRequest,
    updateMaintenanceStatus,
  } = useData()
  const toast = useToast()

  // Tabs: 'rooms', 'pending', 'completed'
  const [activeTab, setActiveTab] = useState('rooms')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [showCompleteModal, setShowCompleteModal] = useState(false)
  const [showReopenModal, setShowReopenModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedReq, setSelectedReq] = useState(null)

  const [targetType, setTargetType] = useState('room') // 'room' | 'common'

  const createSchema = yup.object({
    roomNumber: yup.string().when([], {
      is: () => targetType === 'room',
      then: (s) => s.required('Room number is required'),
      otherwise: (s) => s.notRequired(),
    }),
    commonArea: yup.string().when([], {
      is: () => targetType === 'common',
      then: (s) => s.required('Common area is required'),
      otherwise: (s) => s.notRequired(),
    }),
    floor: yup.string().required('Floor is required'),
    category: yup.string().required('Category is required'),
    priority: yup.string().required('Priority is required'),
    title: yup.string().trim().required('Issue summary title is required').min(3, 'Enter at least 3 characters'),
    description: yup.string().trim(),
    roomBlocked: yup.boolean(),
  })

  const completeSchema = yup.object({
    workDoneRemarks: yup.string().trim().required('Resolution remarks are required').min(5, 'Enter at least 5 characters'),
    materialsUsed: yup.string().trim(),
  })

  const reopenSchema = yup.object({
    reopenReason: yup.string().trim().required('Mandatory reopen reason is required').min(5, 'Enter at least 5 characters'),
  })

  const createForm = useForm({
    resolver: yupResolver(createSchema),
    defaultValues: {
      roomNumber: '',
      commonArea: 'Reception',
      floor: '1',
      category: 'Plumbing',
      priority: 'medium',
      title: '',
      description: '',
      roomBlocked: false,
    },
  })

  const completeForm = useForm({
    resolver: yupResolver(completeSchema),
    defaultValues: { workDoneRemarks: '', materialsUsed: '' },
  })

  const reopenForm = useForm({
    resolver: yupResolver(reopenSchema),
    defaultValues: { reopenReason: '' },
  })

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

  const handleCreate = (data) => {
    addMaintenanceRequest({
      roomNumber: targetType === 'room' ? data.roomNumber : '',
      commonArea: targetType === 'common' ? data.commonArea : '',
      floor: Number(data.floor),
      category: data.category,
      title: data.title,
      description: data.description,
      priority: data.priority,
      roomBlocked: targetType === 'room' ? data.roomBlocked : false,
      assignedTo: 'Internal Staff',
      expectedCompletionDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      reportedBy: user?.name,
    })

    toast.success('Maintenance Reported', `Request logged for ${targetType === 'room' ? `Room ${data.roomNumber}` : data.commonArea}`)
    setShowAddModal(false)
    createForm.reset()
  }

  const handleStartWork = (req) => {
    updateMaintenanceStatus(req.id, MAINTENANCE_STATUS.IN_PROGRESS)
    toast.info('Work Started', `Maintenance #${req.id} set to In Progress.`)
  }

  const handleConfirmComplete = (data) => {
    if (!selectedReq) return
    updateMaintenanceStatus(selectedReq.id, MAINTENANCE_STATUS.COMPLETED, {
      workDoneRemarks: data.workDoneRemarks,
      materialsUsed: data.materialsUsed,
      afterPhotos: [],
    })
    toast.success('Work Completed', `Submitted #${selectedReq.id} for supervisor verification.`)
    setShowCompleteModal(false)
    setSelectedReq(null)
    completeForm.reset()
  }

  const handleVerify = (req) => {
    updateMaintenanceStatus(req.id, MAINTENANCE_STATUS.VERIFIED)
    toast.success('Maintenance Verified', `Issue #${req.id} closed and verified.`)
  }

  const handleConfirmReopen = (data) => {
    if (!selectedReq) return
    updateMaintenanceStatus(selectedReq.id, MAINTENANCE_STATUS.REOPENED, {
      reopenedReason: data.reopenReason,
    })
    toast.warning('Maintenance Reopened', `Task #${selectedReq.id} returned to pending.`)
    setShowReopenModal(false)
    setSelectedReq(null)
    reopenForm.reset()
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            <Wrench className="w-6 h-6 text-primary" />
            Repair & Maintenance Management
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            Centralized tracking of room repairs, facility issues, work assignments, and supervisor verifications (Section 19).
          </p>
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
          size="sm"
          icon={Building}
          onClick={() => setActiveTab('rooms')}
        >
          1. Maintenance Rooms ({roomsUnderMaintenance.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'pending' ? 'primary' : 'secondary'}
          size="sm"
          icon={Clock}
          onClick={() => setActiveTab('pending')}
        >
          2. Maintenance Pending ({openRequests.length})
        </CommonButton>

        <CommonButton
          variant={activeTab === 'completed' ? 'primary' : 'secondary'}
          size="sm"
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
            <h2 className="text-sm font-bold text-text-primary">Rooms & Areas Currently Under Maintenance</h2>
            <span className="text-xs text-text-secondary">Live Room Blocked tracking</span>
          </div>

          <CommonTable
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
                  <div className="flex items-center justify-end gap-1.5">
                    <CommonButton
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedReq(m)
                        setShowDetailModal(true)
                      }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </CommonButton>
                    {m.status !== 'in_progress' && (
                      <CommonButton
                        size="sm"
                        variant="soft"
                        onClick={() => handleStartWork(m)}
                      >
                        Start Work
                      </CommonButton>
                    )}
                    <CommonButton
                      size="sm"
                      variant="success"
                      onClick={() => {
                        setSelectedReq(m)
                        setShowCompleteModal(true)
                      }}
                    >
                      Mark Completed
                    </CommonButton>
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
                  <div className="flex items-center justify-end gap-1.5">
                    <CommonButton
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedReq(m)
                        setShowDetailModal(true)
                      }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </CommonButton>
                    {m.status !== 'verified' && (user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR) && (
                      <CommonButton
                        size="sm"
                        variant="success"
                        onClick={() => handleVerify(m)}
                      >
                        Approve (Verify)
                      </CommonButton>
                    )}
                    <CommonButton
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setSelectedReq(m)
                        setShowReopenModal(true)
                      }}
                    >
                      Reopen
                    </CommonButton>
                  </div>
                ),
              },
            ]}
            rows={completedRequests}
            rowKey="id"
          />
        </div>
      )}

      {/* Add New Maintenance Modal */}
      {showAddModal && (
        <CommonModal
          open={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Add New Maintenance Request"
          footer={
            <>
              <CommonButton
                variant="secondary"
                size="md"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </CommonButton>
              <CommonButton
                type="submit"
                form="add-maintenance-form"
                size="md"
              >
                Submit Request
              </CommonButton>
            </>
          }
        >
          <form id="add-maintenance-form" onSubmit={createForm.handleSubmit(handleCreate)} noValidate className="space-y-4">
            <div className="flex items-center gap-4 text-xs font-semibold">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="targetType"
                  checked={targetType === 'room'}
                  onChange={() => setTargetType('room')}
                />
                Guest Room
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="targetType"
                  checked={targetType === 'common'}
                  onChange={() => setTargetType('common')}
                />
                Common Hotel Area
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {targetType === 'room' ? (
                <Controller
                  name="roomNumber"
                  control={createForm.control}
                  render={({ field }) => (
                    <CommonSelect
                      label="Room Number"
                      required
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      error={createForm.formState.errors.roomNumber?.message}
                      placeholder="Select Room..."
                      options={rooms.map((r) => ({
                        value: r.number,
                        label: `Room ${r.number} (Floor ${r.floor})`,
                      }))}
                    />
                  )}
                />
              ) : (
                <Controller
                  name="commonArea"
                  control={createForm.control}
                  render={({ field }) => (
                    <CommonSelect
                      label="Common Area"
                      required
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      error={createForm.formState.errors.commonArea?.message}
                      options={MAINTENANCE_AREAS.map((a) => ({ value: a, label: a }))}
                    />
                  )}
                />
              )}

              <Controller
                name="floor"
                control={createForm.control}
                render={({ field }) => (
                  <CommonSelect
                    label="Floor"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    error={createForm.formState.errors.floor?.message}
                    options={[
                      { value: '1', label: '1st Floor' },
                      { value: '2', label: '2nd Floor' },
                      { value: '3', label: '3rd Floor' },
                      { value: '4', label: '4th Floor / Terrace' },
                    ]}
                  />
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Controller
                name="category"
                control={createForm.control}
                render={({ field }) => (
                  <CommonSelect
                    label="Maintenance Category"
                    required
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    error={createForm.formState.errors.category?.message}
                    options={MAINTENANCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                )}
              />

              <Controller
                name="priority"
                control={createForm.control}
                render={({ field }) => (
                  <CommonSelect
                    label="Priority"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    error={createForm.formState.errors.priority?.message}
                    options={[
                      { value: 'low', label: 'Low' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'high', label: 'High' },
                      { value: 'urgent', label: 'Urgent' },
                    ]}
                  />
                )}
              />
            </div>

            <Controller
              name="title"
              control={createForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Issue Summary Title"
                  required
                  {...field}
                  error={createForm.formState.errors.title?.message}
                  placeholder="e.g. AC unit leaking water over desk"
                />
              )}
            />

            <Controller
              name="description"
              control={createForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Issue Description & Details"
                  multiline
                  rows={2}
                  {...field}
                  error={createForm.formState.errors.description?.message}
                  placeholder="Describe exact symptoms, sound, or inspection findings..."
                />
              )}
            />

            {targetType === 'room' && (
              <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-400">Block Room from Booking?</span>
                  <p className="text-[11px] text-text-secondary">If enabled, room is marked NOT_AVAILABLE until repair is verified.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <Controller
                    name="roomBlocked"
                    control={createForm.control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="sr-only peer"
                      />
                    )}
                  />
                  <div className="w-9 h-5 bg-surface-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-600"></div>
                </label>
              </div>
            )}
          </form>
        </CommonModal>
      )}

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

      {/* Mark Completed Modal */}
      {showCompleteModal && selectedReq && (
        <CommonModal
          open={showCompleteModal}
          onClose={() => setShowCompleteModal(false)}
          title={`Complete Maintenance Work: #${selectedReq.id}`}
          footer={
            <>
              <CommonButton
                variant="secondary"
                size="md"
                onClick={() => setShowCompleteModal(false)}
              >
                Cancel
              </CommonButton>
              <CommonButton
                type="submit"
                form="complete-maintenance-form"
                size="md"
              >
                Submit Completion
              </CommonButton>
            </>
          }
        >
          <form id="complete-maintenance-form" onSubmit={completeForm.handleSubmit(handleConfirmComplete)} noValidate className="space-y-4">
            <Controller
              name="workDoneRemarks"
              control={completeForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Work Done / Resolution Remarks"
                  required
                  multiline
                  rows={3}
                  {...field}
                  error={completeForm.formState.errors.workDoneRemarks?.message}
                  placeholder="Describe the repair actions taken..."
                />
              )}
            />

            <Controller
              name="materialsUsed"
              control={completeForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Materials / Replacement Parts Used"
                  {...field}
                  error={completeForm.formState.errors.materialsUsed?.message}
                  placeholder="e.g. 1x Washer, 2m PVC pipe, 1x 15A switch..."
                />
              )}
            />
          </form>
        </CommonModal>
      )}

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

      {/* Reopen Modal */}
      {showReopenModal && selectedReq && (
        <CommonModal
          open={showReopenModal}
          onClose={() => setShowReopenModal(false)}
          title={`Reopen Maintenance Request: #${selectedReq.id}`}
          footer={
            <>
              <CommonButton
                variant="secondary"
                size="md"
                onClick={() => setShowReopenModal(false)}
              >
                Cancel
              </CommonButton>
              <CommonButton
                type="submit"
                form="reopen-form"
                variant="danger"
                size="md"
              >
                Confirm Reopen
              </CommonButton>
            </>
          }
        >
          <form id="reopen-form" onSubmit={reopenForm.handleSubmit(handleConfirmReopen)} noValidate className="space-y-4">
            <Controller
              name="reopenReason"
              control={reopenForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Mandatory Reopen Reason"
                  required
                  multiline
                  rows={3}
                  {...field}
                  error={reopenForm.formState.errors.reopenReason?.message}
                  placeholder="Explain why the repair was not satisfactory..."
                />
              )}
            />
          </form>
        </CommonModal>
      )}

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
