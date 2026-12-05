import { useState } from 'react'
import {
  CheckCircle,
  XCircle,
  Plus,
  UserCheck,
  Clock,
  Layers,
  ArrowRight,
  Eye,
  FileText,
  AlertTriangle,
} from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import { TASK_STATUS, TASK_PRIORITY, ROLES } from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import { formatStatusLabel } from '../../utils/formatStatus'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonTable from '../../components/common/CommonTable'
import { toast } from 'react-toastify'
import CreateTaskModal from './modals/CreateTaskModal'
import RejectTaskModal from './modals/RejectTaskModal'
import CompleteTaskModal from './modals/CompleteTaskModal'
export default function TaskVerificationPage() {
  const { user, users } = useAuth()
  const { tasks, createTask, verifyTask, updateTaskStatus, submitTaskCompletion } = useData()
// Role permissions
  const isSupervisorOrOwner = user?.role === ROLES.SUPERVISOR || user?.role === ROLES.OWNER

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [completeModalOpen, setCompleteModalOpen] = useState(false)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)

  const myTasks = (tasks || []).filter((t) => {
    if (isSupervisorOrOwner) return true
    return t.assignedToId === user?.staffId || t.assignedToId === user?.id
  })

  const pendingTasks = myTasks.filter(
    (t) => t.status === TASK_STATUS.VERIFICATION_PENDING
  )

  const handleApprove = (task) => {
    verifyTask(task.id, true, `Approved verified by Supervisor ${user?.name || 'Rajesh'}`)
    toast.success('Task Verified Approved')
  }

  const handleStartTask = (task) => {
    updateTaskStatus(task.id, TASK_STATUS.IN_PROGRESS)
    toast.info('Task Started')
  }

  const handleOpenCompleteModal = (task) => {
    setSelectedTask(task)
    setCompleteModalOpen(true)
  }

  const handleConfirmComplete = (data) => {
    if (!selectedTask) return
    submitTaskCompletion(selectedTask.id, {
      photos: [],
      remarks: data.completionRemarks || 'Task work completed by staff',
    })
    toast.success('Task Submitted')
    setSelectedTask(null)
  }

  const handleOpenReject = (task) => {
    setSelectedTask(task)
    setRejectModalOpen(true)
  }

  const handleConfirmReject = (data) => {
    if (!selectedTask) return
    verifyTask(selectedTask.id, false, data.rejectionReason)
    toast.warning('Rework Required')
  }

  const handleCreateTask = (data) => {
    const assignee = (users || []).find((u) => u.staffId === data.assignedToId || u.id === data.assignedToId)

    createTask({
      title: data.title,
      category: data.category,
      assignedToId: assignee?.staffId || data.assignedToId,
      assignedToName: assignee?.name || 'Assigned Staff',
      assignedRole: assignee?.role || 'hk',
      priority: data.priority,
      dueTime: data.dueTime,
      instructions: data.instructions,
    })

    toast.success('Task Created')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight flex items-center gap-2">
            {isSupervisorOrOwner ? 'Tasks & verification' : 'My tasks'}
          </h1>
        </div>

        {isSupervisorOrOwner && (
          <CommonButton
            onClick={() => setCreateModalOpen(true)}
            icon={Plus}
            size="md"
          >
            Create Daily Task
          </CommonButton>
        )}
      </div>

      {/* Level-1 Verification Queue (Only shown to Supervisor / Owner) */}
      {isSupervisorOrOwner && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-gold" aria-hidden />
              <h2 className="text-sm font-bold text-text-primary">
                Tasks to review ({pendingTasks.length})
              </h2>
            </div>
            <CommonBadge tone={pendingTasks.length > 0 ? 'warning' : 'success'}>
              {pendingTasks.length > 0 ? 'Pending Verification' : 'Queue Clear'}
            </CommonBadge>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="bg-surface rounded-lg border border-dashed border-border p-6 text-center text-xs text-text-secondary">
              No employee tasks currently waiting for supervisor review.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingTasks.map((t) => (
                <div
                  key={t.id}
                  className="bg-surface rounded-xl border border-primary/25 shadow-sm p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-primary">Level 1 Verification</span>
                      <h3 className="text-base font-bold text-text-primary">{t.title}</h3>
                      <p className="text-xs text-text-secondary">
                        Assigned To: <strong className="text-text-primary">{t.assignedToName}</strong> ({t.assignedRole?.toUpperCase()})
                      </p>
                    </div>
                    <CommonBadge tone="violet" dot>Verification Pending</CommonBadge>
                  </div>

                  {t.completionRemarks && (
                    <p className="text-xs text-text-secondary bg-surface-muted p-2 rounded italic">
                      "{t.completionRemarks}"
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-2 border-t border-border">
                    <CommonButton
                      onClick={() => handleApprove(t)}
                      variant="success"
                      size="sm"
                      icon={CheckCircle}
                      className="flex-1"
                    >
                      Approve Task (VERIFIED)
                    </CommonButton>

                    <CommonButton
                      onClick={() => handleOpenReject(t)}
                      variant="danger"
                      size="sm"
                      icon={XCircle}
                      className="flex-1"
                    >
                      Reject (REWORK)
                    </CommonButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* All Tasks Table with CommonTable */}
      <div className="mt-6">
        <CommonTable
          columns={[
            {
              key: 'title',
              header: 'Task Title',
              primary: true,
              render: (t) => <span className="font-bold text-text-primary">{t.title}</span>,
            },
            { key: 'category', header: 'Category' },
            {
              key: 'assignedToName',
              header: 'Assigned To',
              render: (t) => `${t.assignedToName} (${t.assignedRole?.toUpperCase()})`,
            },
            {
              key: 'priority',
              header: 'Priority',
              render: (t) => (
                <CommonBadge tone={t.priority === 'urgent' ? 'error' : t.priority === 'high' ? 'warning' : 'neutral'}>
                  {formatStatusLabel(t.priority)}
                </CommonBadge>
              ),
            },
            { key: 'dueTime', header: 'Due Time' },
            {
              key: 'status',
              header: 'Status',
              render: (t) => (
                <CommonBadge
                  tone={
                    t.status === TASK_STATUS.VERIFIED
                      ? 'success'
                      : t.status === TASK_STATUS.REWORK_REQUIRED
                      ? 'error'
                      : t.status === TASK_STATUS.VERIFICATION_PENDING
                      ? 'violet'
                      : 'neutral'
                  }
                >
                  {formatStatusLabel(t.status)}
                </CommonBadge>
              ),
            },
            {
              key: 'actions',
              header: 'Action',
              render: (t) => {
                return (
                  <div className="flex items-center gap-1.5">
                    <CommonButton
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedTask(t)
                        setDetailModalOpen(true)
                      }}
                      title="View Details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </CommonButton>

                    {t.status === TASK_STATUS.ASSIGNED || t.status === TASK_STATUS.PENDING ? (
                      <CommonButton
                        size="sm"
                        variant="soft"
                        onClick={() => handleStartTask(t)}
                      >
                        Start
                      </CommonButton>
                    ) : t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.REWORK_REQUIRED ? (
                      <CommonButton
                        size="sm"
                        variant="primary"
                        onClick={() => handleOpenCompleteModal(t)}
                      >
                        Complete
                      </CommonButton>
                    ) : t.status === TASK_STATUS.VERIFICATION_PENDING ? (
                      <span className="text-[10px] text-amber-600 font-medium">
                        Under Review
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
                        <CheckCircle className="w-3 h-3" /> Done
                      </span>
                    )}
                  </div>
                )
              },
            },
          ]}
          rows={myTasks || []}
        />
      </div>

      {/* Create Task Modal */}
      <CreateTaskModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        users={users}
        onCreateTask={handleCreateTask}
      />

      <RejectTaskModal
        open={rejectModalOpen}
        task={selectedTask}
        onClose={() => setRejectModalOpen(false)}
        onConfirmReject={handleConfirmReject}
      />

      <CompleteTaskModal
        open={completeModalOpen}
        task={selectedTask}
        onClose={() => setCompleteModalOpen(false)}
        onConfirmComplete={handleConfirmComplete}
      />

      {/* Task Details & Audit History Drawer (APK: TaskScreen / Detail) */}
      {detailModalOpen && selectedTask && (
        <CommonDrawer
          open={detailModalOpen}
          onClose={() => setDetailModalOpen(false)}
          title={`Task: ${selectedTask.title}`}
          description={`${selectedTask.category} · Priority: ${selectedTask.priority?.toUpperCase()} · Due: ${selectedTask.dueTime || '14:00'}`}
          width="sm:max-w-lg"
          footer={
            <CommonButton
              variant="secondary"
              onClick={() => setDetailModalOpen(false)}
            >
              Close
            </CommonButton>
          }
        >
          <div className="space-y-4 text-xs">
            {/* KPI Summary Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Status</span>
                <span className="font-bold text-text-primary mt-0.5 block">{selectedTask.status}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Staff</span>
                <span className="font-bold text-text-primary mt-0.5 block">{selectedTask.assignedToName}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Category</span>
                <span className="font-bold text-text-primary mt-0.5 block">{selectedTask.category}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Due Time</span>
                <span className="font-bold text-text-primary mt-0.5 block">{selectedTask.dueTime || '14:00'}</span>
              </div>
            </div>

            {/* Supervisor Instructions */}
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                Supervisor Instructions
              </span>
              <p className="text-text-secondary leading-relaxed">
                {selectedTask.instructions || 'Standard operation procedure checklist applies. Complete and submit for Level-1 audit.'}
              </p>
            </div>

            {/* Staff Work Remarks */}
            {selectedTask.completionRemarks && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                <span className="font-bold text-emerald-800 dark:text-emerald-400 block text-[11px] uppercase tracking-wide">
                  Staff Completion Note
                </span>
                <p className="text-text-secondary italic">
                  &quot;{selectedTask.completionRemarks}&quot;
                </p>
              </div>
            )}

            {/* Rejection / Rework Note if present */}
            {selectedTask.status === TASK_STATUS.REWORK_REQUIRED && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 space-y-1">
                <span className="font-bold text-rose-800 dark:text-rose-400 block text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Supervisor Rework Directive
                </span>
                <p className="text-text-secondary italic">
                  &quot;Work proof rejected by supervisor. Please re-check corners, floor mopping and resubmit.&quot;
                </p>
              </div>
            )}

            {/* Timeline History */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Task Event Timeline
              </h4>
              <div className="space-y-2 border-l-2 border-primary/30 pl-3 ml-1.5">
                <div className="space-y-0.5">
                  <span className="font-bold text-text-primary block">1. Task Assigned</span>
                  <span className="text-[11px] text-text-secondary block">
                    Created and delegated to {selectedTask.assignedToName} ({selectedTask.assignedRole?.toUpperCase()})
                  </span>
                </div>

                {selectedTask.status !== TASK_STATUS.ASSIGNED && selectedTask.status !== TASK_STATUS.PENDING && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-text-primary block">2. In Progress</span>
                    <span className="text-[11px] text-text-secondary block">
                      Staff started duty. Task status set to IN_PROGRESS.
                    </span>
                  </div>
                )}

                {(selectedTask.status === TASK_STATUS.VERIFICATION_PENDING || selectedTask.status === TASK_STATUS.VERIFIED) && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-amber-600 block">3. Submitted for Verification</span>
                    <span className="text-[11px] text-text-secondary block">
                      Completion notes logged. Level-1 supervisor review pending.
                    </span>
                  </div>
                )}

                {selectedTask.status === TASK_STATUS.VERIFIED && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-emerald-600 block">4. Verified & Closed</span>
                    <span className="text-[11px] text-text-secondary block">
                      Supervisor approved work proof. Task marked VERIFIED.
                    </span>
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
