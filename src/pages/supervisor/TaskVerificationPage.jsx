import { useMemo, useState } from 'react'
import {
  CheckCircle,
  XCircle,
  Plus,
  Clock,
  FileText,
  AlertTriangle,
  Eye,
  Pencil,
  Trash2,
  UserCheck,
  Send,
  MessageSquare,
  Gauge,
  PlayCircle,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  useAddTaskComment,
  useAssignTask,
  useCompleteTask,
  useCreateTask,
  useDeleteTask,
  useStartTask,
  useSubmitTaskVerification,
  useTask,
  useTasks,
  useUpdateTask,
  useUpdateTaskProgress,
  useVerifyTask,
} from '../../hooks/tasks/useTasksHooks'
import { useUsers } from '../../hooks/users/useUsersHooks'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useDebounce } from '../../hooks/useDebounce'
import { TASK_STATUS, TASK_STATUS_LABELS, ROLES } from '../../utils/constants'
import { extractItem, extractList, extractTotal, getId, refName } from '../../utils/apiData'
import { formatDateTime } from '../../utils/formatDate'
import CommonButton from '../../components/common/CommonButton'
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonInput from '../../components/common/CommonInput'
import CommonSearch from '../../components/common/CommonSearch'
import CommonSelect from '../../components/common/CommonSelect'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import { formatStatusLabel } from '../../utils/formatStatus'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonTable from '../../components/common/CommonTable'
import CreateTaskModal from './modals/CreateTaskModal'
import RejectTaskModal from './modals/RejectTaskModal'
import CompleteTaskModal from './modals/CompleteTaskModal'
import AssignTaskModal from './modals/AssignTaskModal'
import TaskProgressModal from './modals/TaskProgressModal'

const STATUS_FILTER_OPTIONS = Object.values(TASK_STATUS).map((s) => ({ value: s, label: TASK_STATUS_LABELS[s] }))
const PRIORITY_FILTER_OPTIONS = ['low', 'medium', 'high', 'urgent'].map((p) => ({ value: p, label: formatStatusLabel(p) }))

const statusTone = (status) =>
  status === TASK_STATUS.VERIFIED
    ? 'success'
    : status === TASK_STATUS.REWORK_REQUIRED || status === TASK_STATUS.REJECTED
      ? 'error'
      : status === TASK_STATUS.VERIFICATION_PENDING
        ? 'violet'
        : status === TASK_STATUS.IN_PROGRESS
          ? 'info'
          : 'neutral'

// Normalizes an API task (populated or id-only refs) into the shape the UI renders.
const normalizeTask = (t, userById = {}) => {
  if (!t) return null
  const assigneeRef = t.assignedTo
  const assignedToId = getId(assigneeRef) || (typeof assigneeRef === 'string' ? assigneeRef : '')
  const assignee = typeof assigneeRef === 'object' && assigneeRef ? assigneeRef : userById[assignedToId]
  const roomRef = t.room || t.roomId
  const comments = Array.isArray(t.comments) ? t.comments : []
  return {
    ...t,
    id: getId(t),
    assignedToId,
    assignedToName: assignee ? refName(assignee, 'Unassigned') : 'Unassigned',
    assignedRole: assignee?.role || '',
    roomId: getId(roomRef) || (typeof roomRef === 'string' ? roomRef : ''),
    roomNumber: roomRef?.roomNumber || t.roomNumber || '',
    dueLabel: t.dueDate ? formatDateTime(t.dueDate) : '—',
    instructions: t.description,
    progressPercent: Number(t.progressPercent ?? t.progress ?? 0),
    completionRemarks: t.completionNote || t.completionRemarks || t.completion?.note || '',
    reviewNote: t.verificationNote || t.reviewNote || t.rejectionReason || t.verification?.note || '',
    comments,
  }
}

export default function TaskVerificationPage() {
  const { user } = useAuth()
  const isSupervisorOrOwner = user?.role === ROLES.SUPERVISOR || user?.role === ROLES.OWNER

  // List filters & pagination
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const debouncedSearch = useDebounce(search, 400)

  const listParams = {
    page,
    limit: pageSize,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(!isSupervisorOrOwner && user?.id ? { assignedTo: user.id } : {}),
  }

  const { data: tasksRes, isLoading: isTasksLoading } = useTasks(listParams, { enabled: Boolean(user) })
  const { data: pendingRes } = useTasks(
    { status: TASK_STATUS.VERIFICATION_PENDING, page: 1, limit: 50 },
    { enabled: isSupervisorOrOwner },
  )
  const { data: usersRes } = useUsers(undefined, { enabled: isSupervisorOrOwner })
  const { data: roomsRes } = useRooms(undefined, { enabled: isSupervisorOrOwner })

  const createTaskMutation = useCreateTask()
  const updateTaskMutation = useUpdateTask()
  const deleteTaskMutation = useDeleteTask()
  const assignTaskMutation = useAssignTask()
  const startTaskMutation = useStartTask()
  const progressMutation = useUpdateTaskProgress()
  const completeTaskMutation = useCompleteTask()
  const submitVerificationMutation = useSubmitTaskVerification()
  const verifyTaskMutation = useVerifyTask()
  const addCommentMutation = useAddTaskComment()

  const allUsers = useMemo(
    () => extractList(usersRes, 'users').map((u) => ({ ...u, id: getId(u) })),
    [usersRes],
  )
  const userById = useMemo(() => Object.fromEntries(allUsers.map((u) => [u.id, u])), [allUsers])
  const assignableUsers = useMemo(() => {
    const staff = allUsers.filter((u) => u.role === ROLES.HK || u.role === ROLES.FO)
    return staff.length ? staff : allUsers
  }, [allUsers])

  const rooms = useMemo(
    () =>
      extractList(roomsRes, 'rooms').map((r) => ({
        ...r,
        id: getId(r),
        number: r.roomNumber || r.number,
      })),
    [roomsRes],
  )

  const tasks = useMemo(
    () => extractList(tasksRes, 'tasks').map((t) => normalizeTask(t, userById)),
    [tasksRes, userById],
  )
  const totalTasks = extractTotal(tasksRes, tasks.length)
  const pendingTasks = useMemo(
    () => extractList(pendingRes, 'tasks').map((t) => normalizeTask(t, userById)),
    [pendingRes, userById],
  )

  // Modals / drawer
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [progressModalOpen, setProgressModalOpen] = useState(false)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [completeModalOpen, setCompleteModalOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [commentText, setCommentText] = useState('')

  // Fresh task details (incl. comments) for the drawer
  const { data: taskDetailRes, isFetching: isDetailFetching } = useTask(
    detailModalOpen ? selectedTask?.id : null,
  )
  const detailTask = useMemo(() => {
    const fresh = extractItem(taskDetailRes, 'task')
    return fresh && getId(fresh) ? normalizeTask(fresh, userById) : selectedTask
  }, [taskDetailRes, selectedTask, userById])

  const resetPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const openWith = (task, setOpen) => {
    setSelectedTask(task)
    setOpen(true)
  }

  // Wraps a mutation call; returns true on success so modals know to close.
  const run = async (fn) => {
    try {
      await fn()
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleCreateTask = (payload) => run(() => createTaskMutation.mutateAsync(payload))

  const handleUpdateTask = (payload) => {
    if (!selectedTask) return false
    return run(() => updateTaskMutation.mutateAsync({ id: selectedTask.id, data: payload }))
  }

  const handleConfirmDelete = async () => {
    if (!selectedTask) return
    const ok = await run(() => deleteTaskMutation.mutateAsync(selectedTask.id))
    if (ok) {
      setDeleteDialogOpen(false)
      setDetailModalOpen(false)
      setSelectedTask(null)
    }
  }

  const handleConfirmAssign = (data) => {
    if (!selectedTask) return false
    return run(() => assignTaskMutation.mutateAsync({ id: selectedTask.id, data }))
  }

  const handleStartTask = (task) => run(() => startTaskMutation.mutateAsync({ id: task.id }))

  const handleConfirmProgress = (data) => {
    if (!selectedTask) return false
    return run(() => progressMutation.mutateAsync({ id: selectedTask.id, data }))
  }

  const handleConfirmComplete = (data) => {
    if (!selectedTask) return false
    return run(() => completeTaskMutation.mutateAsync({ id: selectedTask.id, data }))
  }

  const handleSubmitVerification = (task) => run(() => submitVerificationMutation.mutateAsync({ id: task.id }))

  const handleApprove = (task) =>
    run(() =>
      verifyTaskMutation.mutateAsync({
        id: task.id,
        data: { decision: 'approve', note: `Approved by ${user?.name || 'Supervisor'}` },
      }),
    )

  const handleConfirmReject = (data) => {
    if (!selectedTask) return false
    return run(() => verifyTaskMutation.mutateAsync({ id: selectedTask.id, data }))
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    const message = commentText.trim()
    if (!message || !selectedTask) return
    const ok = await run(() => addCommentMutation.mutateAsync({ id: selectedTask.id, data: { message } }))
    if (ok) setCommentText('')
  }

  const canAct = (task) => isSupervisorOrOwner || task.assignedToId === user?.id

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
                        Assigned To: <strong className="text-text-primary">{t.assignedToName}</strong>
                        {t.assignedRole ? ` (${t.assignedRole.toUpperCase()})` : ''}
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
                      loading={verifyTaskMutation.isPending && verifyTaskMutation.variables?.id === t.id}
                    >
                      Approve Task (VERIFIED)
                    </CommonButton>

                    <CommonButton
                      onClick={() => openWith(t, setRejectModalOpen)}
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

      {/* Filters */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <CommonSearch value={search} onChange={resetPage(setSearch)} placeholder="Search tasks…" />
        <CommonSelect
          value={statusFilter}
          onChange={(e) => resetPage(setStatusFilter)(e.target.value)}
          placeholder="All statuses"
          options={STATUS_FILTER_OPTIONS}
          aria-label="Filter by status"
        />
        <CommonSelect
          value={priorityFilter}
          onChange={(e) => resetPage(setPriorityFilter)(e.target.value)}
          placeholder="All priorities"
          options={PRIORITY_FILTER_OPTIONS}
          aria-label="Filter by priority"
        />
      </div>

      {/* All Tasks Table with CommonTable */}
      <div>
        <CommonTable
          loading={isTasksLoading}
          pagination={{
            page,
            pageSize,
            total: totalTasks,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size)
              setPage(1)
            },
          }}
          columns={[
            {
              key: 'title',
              header: 'Task Title',
              primary: true,
              render: (t) => (
                <div>
                  <span className="font-bold text-text-primary">{t.title}</span>
                  {t.roomNumber && <span className="block text-[11px] text-text-secondary">Room {t.roomNumber}</span>}
                </div>
              ),
            },
            { key: 'category', header: 'Category', render: (t) => formatStatusLabel(t.category) },
            {
              key: 'assignedToName',
              header: 'Assigned To',
              render: (t) => `${t.assignedToName}${t.assignedRole ? ` (${t.assignedRole.toUpperCase()})` : ''}`,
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
            { key: 'dueLabel', header: 'Due' },
            {
              key: 'status',
              header: 'Status',
              render: (t) => (
                <div className="space-y-1">
                  <CommonBadge tone={statusTone(t.status)}>{formatStatusLabel(t.status)}</CommonBadge>
                  {t.status === TASK_STATUS.IN_PROGRESS && (
                    <span className="block text-[10px] text-text-secondary">{t.progressPercent}% done</span>
                  )}
                </div>
              ),
            },
            {
              key: 'actions',
              header: 'Action',
              className: 'text-right',
              render: (t) => {
                const allowed = canAct(t)
                const canStart = t.status === TASK_STATUS.ASSIGNED || t.status === TASK_STATUS.PENDING
                const inProgress = t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.REWORK_REQUIRED
                return (
                  <div className="flex justify-end">
                    <CommonActionMenu
                      label={`Actions for ${t.title}`}
                      items={[
                        { label: 'View details', icon: Eye, onClick: () => openWith(t, setDetailModalOpen) },
                        {
                          label: 'Start task',
                          icon: PlayCircle,
                          hidden: !allowed || !canStart || (t.status === TASK_STATUS.PENDING && !t.assignedToId),
                          loading: startTaskMutation.isPending && startTaskMutation.variables?.id === t.id,
                          onClick: () => handleStartTask(t),
                        },
                        {
                          label: 'Update progress',
                          icon: Gauge,
                          hidden: !allowed || !inProgress,
                          onClick: () => openWith(t, setProgressModalOpen),
                        },
                        {
                          label: 'Mark complete',
                          icon: CheckCircle,
                          tone: 'success',
                          hidden: !allowed || !inProgress,
                          onClick: () => openWith(t, setCompleteModalOpen),
                        },
                        {
                          label: 'Submit for verification',
                          icon: Send,
                          hidden: !allowed || t.status !== TASK_STATUS.COMPLETED,
                          loading: submitVerificationMutation.isPending && submitVerificationMutation.variables?.id === t.id,
                          onClick: () => handleSubmitVerification(t),
                        },
                        {
                          label: t.assignedToId ? 'Reassign' : 'Assign',
                          icon: UserCheck,
                          divider: true,
                          hidden: !isSupervisorOrOwner,
                          onClick: () => openWith(t, setAssignModalOpen),
                        },
                        {
                          label: 'Edit',
                          icon: Pencil,
                          hidden: !isSupervisorOrOwner,
                          onClick: () => openWith(t, setEditModalOpen),
                        },
                        {
                          label: 'Delete',
                          icon: Trash2,
                          tone: 'danger',
                          divider: true,
                          hidden: !isSupervisorOrOwner,
                          onClick: () => openWith(t, setDeleteDialogOpen),
                        },
                      ]}
                    />
                  </div>
                )
              },
            },
          ]}
          rows={tasks}
          rowKey="id"
        />
      </div>

      {/* Create Task Modal */}
      <CreateTaskModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        users={assignableUsers}
        rooms={rooms}
        onSubmit={handleCreateTask}
        loading={createTaskMutation.isPending}
      />

      {/* Edit Task Modal */}
      <CreateTaskModal
        open={editModalOpen}
        task={editModalOpen ? detailTask : null}
        onClose={() => setEditModalOpen(false)}
        rooms={rooms}
        onSubmit={handleUpdateTask}
        loading={updateTaskMutation.isPending}
      />

      <AssignTaskModal
        open={assignModalOpen}
        task={selectedTask}
        users={assignableUsers}
        onClose={() => setAssignModalOpen(false)}
        onConfirmAssign={handleConfirmAssign}
        loading={assignTaskMutation.isPending}
      />

      <TaskProgressModal
        open={progressModalOpen}
        task={selectedTask}
        onClose={() => setProgressModalOpen(false)}
        onConfirmProgress={handleConfirmProgress}
        loading={progressMutation.isPending}
      />

      <RejectTaskModal
        open={rejectModalOpen}
        task={selectedTask}
        onClose={() => setRejectModalOpen(false)}
        onConfirmReject={handleConfirmReject}
        loading={verifyTaskMutation.isPending}
      />

      <CompleteTaskModal
        open={completeModalOpen}
        task={selectedTask}
        onClose={() => setCompleteModalOpen(false)}
        onConfirmComplete={handleConfirmComplete}
        loading={completeTaskMutation.isPending}
      />

      <CommonConfirmDialog
        open={deleteDialogOpen}
        title="Delete task?"
        message={`"${selectedTask?.title || ''}" will be permanently deleted.`}
        confirmLabel="Delete"
        loading={deleteTaskMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      {/* Task Details & Audit History Drawer (APK: TaskScreen / Detail) */}
      {detailModalOpen && detailTask && (
        <CommonDrawer
          open={detailModalOpen}
          onClose={() => {
            setDetailModalOpen(false)
            setCommentText('')
          }}
          title={`Task: ${detailTask.title}`}
          description={`${formatStatusLabel(detailTask.category)} · Priority: ${detailTask.priority?.toUpperCase() || '—'} · Due: ${detailTask.dueLabel}`}
          width="sm:max-w-lg"
          footer={
            <div className="flex flex-wrap items-center justify-end gap-2 w-full">
              {isSupervisorOrOwner && (
                <>
                  <CommonButton variant="outline" size="sm" icon={Pencil} onClick={() => setEditModalOpen(true)}>
                    Edit
                  </CommonButton>
                  <CommonButton variant="outline" size="sm" icon={UserCheck} onClick={() => setAssignModalOpen(true)}>
                    {detailTask.assignedToId ? 'Reassign' : 'Assign'}
                  </CommonButton>
                  <CommonButton variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteDialogOpen(true)}>
                    Delete
                  </CommonButton>
                </>
              )}
              <CommonButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDetailModalOpen(false)
                  setCommentText('')
                }}
              >
                Close
              </CommonButton>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            {/* KPI Summary Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Status', value: formatStatusLabel(detailTask.status) },
                { label: 'Assigned Staff', value: detailTask.assignedToName || '—' },
                { label: 'Category', value: formatStatusLabel(detailTask.category) },
                { label: 'Due', value: detailTask.dueLabel },
              ].map((card) => (
                <div key={card.label} className="min-w-0 p-2.5 rounded-xl border border-border bg-surface-muted">
                  <span className="text-[10px] text-text-secondary block">{card.label}</span>
                  <span className="font-bold text-text-primary mt-0.5 block break-words leading-snug" title={card.value}>
                    {card.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Progress */}
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary text-[11px] uppercase tracking-wide">Progress</span>
                <span className="font-bold text-primary">{detailTask.progressPercent}%</span>
              </div>
              <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, detailTask.progressPercent))}%` }}
                />
              </div>
            </div>

            {/* Supervisor Instructions */}
            <div className="p-3 rounded-xl border border-border bg-surface space-y-1">
              <span className="font-bold text-text-primary block text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                Supervisor Instructions
              </span>
              <p className="text-text-secondary leading-relaxed">
                {detailTask.instructions || 'Standard operation procedure checklist applies. Complete and submit for Level-1 audit.'}
              </p>
            </div>

            {/* Staff Work Remarks */}
            {detailTask.completionRemarks && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                <span className="font-bold text-emerald-800 dark:text-emerald-400 block text-[11px] uppercase tracking-wide">
                  Staff Completion Note
                </span>
                <p className="text-text-secondary italic">
                  &quot;{detailTask.completionRemarks}&quot;
                </p>
              </div>
            )}

            {/* Rejection / Rework Note if present */}
            {(detailTask.status === TASK_STATUS.REWORK_REQUIRED || detailTask.status === TASK_STATUS.REJECTED) && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 space-y-1">
                <span className="font-bold text-rose-800 dark:text-rose-400 block text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Supervisor {detailTask.status === TASK_STATUS.REJECTED ? 'Rejection' : 'Rework Directive'}
                </span>
                <p className="text-text-secondary italic">
                  &quot;{detailTask.reviewNote || 'Work proof rejected by supervisor. Please re-check and resubmit.'}&quot;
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
                    Created and delegated to {detailTask.assignedToName}
                    {detailTask.assignedRole ? ` (${detailTask.assignedRole.toUpperCase()})` : ''}
                  </span>
                </div>

                {detailTask.status !== TASK_STATUS.ASSIGNED && detailTask.status !== TASK_STATUS.PENDING && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-text-primary block">2. In Progress</span>
                    <span className="text-[11px] text-text-secondary block">
                      Staff started duty. Task status set to IN_PROGRESS.
                    </span>
                  </div>
                )}

                {(detailTask.status === TASK_STATUS.VERIFICATION_PENDING || detailTask.status === TASK_STATUS.VERIFIED) && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-amber-600 block">3. Submitted for Verification</span>
                    <span className="text-[11px] text-text-secondary block">
                      Completion notes logged. Level-1 supervisor review pending.
                    </span>
                  </div>
                )}

                {detailTask.status === TASK_STATUS.VERIFIED && (
                  <div className="space-y-0.5">
                    <span className="font-bold text-emerald-600 block">4. Verified & Closed</span>
                    <span className="text-[11px] text-text-secondary block">
                      Supervisor approved work proof. Task marked VERIFIED.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Comments */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-primary" />
                Comments ({detailTask.comments.length})
                {isDetailFetching && <span className="text-[10px] font-normal text-text-secondary normal-case">Refreshing…</span>}
              </h4>
              <div className="space-y-2">
                {detailTask.comments.length === 0 ? (
                  <p className="text-[11px] text-text-secondary">No comments yet.</p>
                ) : (
                  detailTask.comments.map((c, idx) => (
                    <div key={getId(c) || idx} className="p-2.5 rounded-lg border border-border bg-surface-muted">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-text-primary">
                          {refName(c.author || c.user || c.createdBy || c.commentedBy, 'Staff')}
                        </span>
                        {c.createdAt && (
                          <span className="text-[10px] text-text-secondary">{formatDateTime(c.createdAt)}</span>
                        )}
                      </div>
                      <p className="text-text-secondary mt-0.5">{c.message || c.text}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleAddComment} className="mt-2 flex items-end gap-2">
                <CommonInput
                  className="flex-1"
                  label="Add comment"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment…"
                />
                <CommonButton
                  type="submit"
                  size="md"
                  icon={Send}
                  disabled={!commentText.trim()}
                  loading={addCommentMutation.isPending}
                >
                  Post
                </CommonButton>
              </form>
            </div>
          </div>
        </CommonDrawer>
      )}
    </div>
  )
}
