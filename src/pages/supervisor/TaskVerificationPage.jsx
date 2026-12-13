import { useMemo, useState } from 'react'
import {
  CheckCircle,
  XCircle,
  Plus,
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
import { can, MODULES, ACTIONS } from '../../utils/permissions'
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
import CommonEmptyState from '../../components/common/CommonEmptyState'
import CommonTable from '../../components/common/CommonTable'
import CreateTaskModal from './modals/CreateTaskModal'
import RejectTaskModal from './modals/RejectTaskModal'
import CompleteTaskModal from './modals/CompleteTaskModal'
import AssignTaskModal from './modals/AssignTaskModal'
import TaskProgressModal from './modals/TaskProgressModal'
import TaskDetailsContent, { TaskDetailsSkeleton } from './TaskDetailsContent'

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
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [roomFilter, setRoomFilter] = useState('')
  const [sort, setSort] = useState('createdAt:desc')
  const debouncedSearch = useDebounce(search, 400)
  const [sortBy, sortOrder] = sort.split(':')

  // GET /tasks?page&limit&sortBy&sortOrder&search&status&priority&assignedTo&roomId
  // Staff only ever see their own tasks; managers can filter by assignee and room.
  const listParams = {
    page,
    limit: pageSize,
    sortBy,
    sortOrder,
    search: debouncedSearch,
    status: statusFilter,
    priority: priorityFilter,
    assignedTo: isSupervisorOrOwner ? assigneeFilter : user?.id,
    roomId: isSupervisorOrOwner ? roomFilter : '',
  }
  const hasFilters = Boolean(search || statusFilter || priorityFilter || assigneeFilter || roomFilter)
  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setPriorityFilter('')
    setAssigneeFilter('')
    setRoomFilter('')
    setPage(1)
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
  // GET /tasks/:id — the drawer shows only this response, never the list row.
  const {
    data: taskDetailRes,
    isLoading: isDetailLoading,
    isFetching: isDetailFetching,
    isError: isDetailError,
    refetch: refetchDetail,
  } = useTask(detailModalOpen || editModalOpen ? selectedTask?.id : null)
  const detailTask = useMemo(() => {
    const fresh = extractItem(taskDetailRes, 'task')
    return fresh && getId(fresh) ? normalizeTask(fresh, userById) : null
  }, [taskDetailRes, userById])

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

        {can(user, MODULES.TASKS, ACTIONS.CREATE) && (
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
      <div className={`mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 ${isSupervisorOrOwner ? 'lg:grid-cols-6' : 'lg:grid-cols-4'}`}>
        <CommonSearch value={search} onChange={resetPage(setSearch)} placeholder="Search tasks…" label="Search tasks" />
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
        {isSupervisorOrOwner && (
          <>
            <CommonSelect
              value={assigneeFilter}
              onChange={(e) => resetPage(setAssigneeFilter)(e.target.value)}
              placeholder="All assignees"
              options={assignableUsers.map((u) => ({ value: u.id, label: `${u.name}${u.employeeId ? ` · ${u.employeeId}` : ''}` }))}
              aria-label="Filter by assignee"
            />
            <CommonSelect
              value={roomFilter}
              onChange={(e) => resetPage(setRoomFilter)(e.target.value)}
              placeholder="All rooms"
              options={[...rooms]
                .sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }))
                .map((r) => ({ value: r.id, label: `Room ${r.number}` }))}
              aria-label="Filter by room"
            />
          </>
        )}
        <CommonSelect
          value={sort}
          onChange={(e) => resetPage(setSort)(e.target.value)}
          options={[
            { value: 'createdAt:desc', label: 'Newest first' },
            { value: 'createdAt:asc', label: 'Oldest first' },
            { value: 'dueDate:asc', label: 'Due soonest' },
            { value: 'priority:desc', label: 'Priority' },
          ]}
          aria-label="Sort tasks"
        />
      </div>
      {hasFilters && (
        <div className="mt-2 flex justify-end">
          <CommonButton variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </CommonButton>
        </div>
      )}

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
                          hidden: !can(user, MODULES.TASKS, ACTIONS.UPDATE),
                          onClick: () => openWith(t, setAssignModalOpen),
                        },
                        {
                          label: 'Edit',
                          icon: Pencil,
                          hidden: !can(user, MODULES.TASKS, ACTIONS.UPDATE),
                          onClick: () => openWith(t, setEditModalOpen),
                        },
                        {
                          label: 'Delete',
                          icon: Trash2,
                          tone: 'danger',
                          divider: true,
                          hidden: !can(user, MODULES.TASKS, ACTIONS.DELETE),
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
        task={editModalOpen ? detailTask || selectedTask : null}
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
      {detailModalOpen && (
        <CommonDrawer
          open={detailModalOpen}
          onClose={() => {
            setDetailModalOpen(false)
            setCommentText('')
          }}
          title={detailTask?.title || 'Task details'}
          description={detailTask ? `Task details · Due ${detailTask.dueLabel}` : 'Loading task…'}
          width="sm:max-w-2xl"
          footer={
            <div className="flex flex-wrap items-center justify-end gap-2 w-full">
              {detailTask && (
                <>
                  {can(user, MODULES.TASKS, ACTIONS.UPDATE) && (
                    <>
                      <CommonButton variant="outline" size="sm" icon={Pencil} onClick={() => setEditModalOpen(true)}>
                        Edit
                      </CommonButton>
                      <CommonButton variant="outline" size="sm" icon={UserCheck} onClick={() => setAssignModalOpen(true)}>
                        {detailTask.assignedToId ? 'Reassign' : 'Assign'}
                      </CommonButton>
                    </>
                  )}
                  {can(user, MODULES.TASKS, ACTIONS.DELETE) && (
                    <CommonButton variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteDialogOpen(true)}>
                      Delete
                    </CommonButton>
                  )}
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
          {isDetailError ? (
            <CommonEmptyState
              variant="error"
              compact
              title="Couldn't load this task"
              description="Check your connection and try again."
              action={
                <CommonButton variant="secondary" onClick={() => refetchDetail()}>
                  Retry
                </CommonButton>
              }
            />
          ) : isDetailLoading || !detailTask ? (
            <TaskDetailsSkeleton />
          ) : (
          <div className="space-y-5 text-xs">
            <TaskDetailsContent task={detailTask} userById={userById} />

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
          )}
        </CommonDrawer>
      )}
    </div>
  )
}
