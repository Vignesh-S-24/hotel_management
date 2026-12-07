import { useState } from 'react'
import {
  Users as UsersIcon,
  UserPlus,
  Shield,
  Mail,
  Phone,
  Trash2,
  Eye,
  BedDouble,
  CheckSquare,
  LayoutGrid,
  Table as TableIcon,
  Pencil,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useAssignUserRole,
  useUpdateUserAvailability,
  useDeleteUser,
} from '../../hooks/users/useUsersHooks'
import { ROLE_LABELS, ROLES } from '../../utils/constants'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonTable from '../../components/common/CommonTable'
import CommonPagination from '../../components/common/CommonPagination'
import { Skeleton } from '../../components/common/CommonLoader'
import AddEmployeeModal from './users/AddEmployeeModal'

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [viewMode, setViewMode] = useState('table')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [selectedStaffForDetail, setSelectedStaffForDetail] = useState(null)
  const [filterRole, setFilterRole] = useState('all')

  const { data: usersRes, isLoading } = useUsers({
    page,
    limit: pageSize,
    ...(filterRole !== 'all' ? { role: filterRole } : {}),
  })
  const users = Array.isArray(usersRes?.data?.users)
    ? usersRes.data.users
    : Array.isArray(usersRes?.data)
      ? usersRes.data
      : Array.isArray(usersRes)
        ? usersRes
        : []
  const totalUsers = usersRes?.meta?.total ?? users.length
  const createUserMutation = useCreateUser()
  const updateUserMutation = useUpdateUser()
  const assignRoleMutation = useAssignUserRole()
  const updateAvailabilityMutation = useUpdateUserAvailability()
  const deleteUserMutation = useDeleteUser()

  const { rooms = [], tasks = [] } = useData()

  const roleBadgeVariant = {
    [ROLES.OWNER]: 'default',
    [ROLES.SUPERVISOR]: 'info',
    [ROLES.FO]: 'warning',
    [ROLES.HK]: 'success',
  }

  const availabilityTones = {
    available: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    busy: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    off_duty: 'bg-slate-500/10 text-slate-600 border-slate-500/20',
    on_leave: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
  }

  const handleAddUser = async (data) => {
    try {
      await createUserMutation.mutateAsync({
        employeeId: data.employeeId.trim(),
        name: data.name.trim(),
        email: data.email.trim(),
        password: data.password,
        role: data.role,
        phone: data.phone.trim(),
        title: ROLE_LABELS[data.role] || data.role,
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleUpdateUser = async (e) => {
    e.preventDefault()
    if (!editingUser) return
    try {
      await updateUserMutation.mutateAsync({
        id: editingUser._id || editingUser.id,
        data: {
          name: editingUser.name?.trim(),
          email: editingUser.email?.trim(),
          phone: editingUser.phone?.trim(),
        },
      })
      setEditingUser(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleDelete = async (id, userName) => {
    if (id === (currentUser?._id || currentUser?.id)) {
      toast.error('You cannot delete your own account.')
      return
    }
    if (window.confirm(`Are you sure you want to remove ${userName}?`)) {
      try {
        await deleteUserMutation.mutateAsync(id)
      } catch {
        /* error toast handled globally by axiosInstance */
      }
    }
  }

  const filteredUsers = users.filter((u) => {
    if (filterRole === 'all') return true
    return u.role === filterRole
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            User & Staff Management
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-primary text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-primary text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
          </div>

          {currentUser?.role === ROLES.OWNER && (
            <CommonButton
              variant="primary"
              icon={UserPlus}
              onClick={() => setShowAddModal(true)}
            >
              Add New Employee
            </CommonButton>
          )}
        </div>
      </div>

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterRole('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            filterRole === 'all'
              ? 'bg-primary text-white font-semibold'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          }`}
        >
          All Users ({users.length})
        </button>
        {Object.entries(ROLE_LABELS).map(([rKey, rLabel]) => {
          const count = users.filter((u) => u.role === rKey).length
          return (
            <button
              key={rKey}
              onClick={() => setFilterRole(rKey)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                filterRole === rKey
                  ? 'bg-primary text-white font-semibold'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {rLabel} ({count})
            </button>
          )
        })}
      </div>

      {/* User Table or Grid View */}
      {viewMode === 'table' ? (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <CommonTable
            loading={isLoading}
            rows={filteredUsers}
            rowKey={(u) => u._id || u.id}
            columns={[
              {
                key: 'name',
                header: 'Employee',
                render: (u) => (
                  <div>
                    <div className="font-semibold text-foreground">{u.name}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </div>
                ),
              },
              {
                key: 'employeeId',
                header: 'Employee ID',
                render: (u) => <span className="font-mono text-xs">{u.employeeId}</span>,
              },
              {
                key: 'role',
                header: 'Role',
                render: (u) =>
                  currentUser?.role === ROLES.OWNER ? (
                    <CommonSelect
                      value={u.role}
                      disabled={
                        (u._id || u.id) === (currentUser?._id || currentUser?.id) ||
                        assignRoleMutation.isPending
                      }
                      onChange={async (e) => {
                        try {
                          await assignRoleMutation.mutateAsync({
                            id: u._id || u.id,
                            data: { role: e.target.value },
                          })
                        } catch {
                          /* error toast handled globally by axiosInstance */
                        }
                      }}
                      selectClassName="!py-1 !text-xs"
                      options={[
                        { value: ROLES.OWNER, label: 'Owner' },
                        { value: ROLES.SUPERVISOR, label: 'Supervisor' },
                        { value: ROLES.FO, label: 'Front Office' },
                        { value: ROLES.HK, label: 'Housekeeping' },
                      ]}
                    />
                  ) : (
                    <CommonBadge variant={roleBadgeVariant[u.role] || 'default'}>
                      {ROLE_LABELS[u.role] || u.role}
                    </CommonBadge>
                  ),
              },
              {
                key: 'availabilityStatus',
                header: 'Availability',
                render: (u) => (
                  <CommonSelect
                    value={u.availabilityStatus || 'available'}
                    disabled={
                      (currentUser?.role !== ROLES.OWNER && currentUser?.role !== ROLES.SUPERVISOR) ||
                      updateAvailabilityMutation.isPending
                    }
                    onChange={async (e) => {
                      try {
                        await updateAvailabilityMutation.mutateAsync({
                          id: u._id || u.id,
                          data: { availabilityStatus: e.target.value },
                        })
                      } catch {
                        /* error toast handled globally by axiosInstance */
                      }
                    }}
                    selectClassName={`!py-1 !text-xs ${
                      availabilityTones[u.availabilityStatus || 'available'] || availabilityTones.available
                    }`}
                    options={[
                      { value: 'available', label: 'Available' },
                      { value: 'busy', label: 'Busy' },
                      { value: 'off_duty', label: 'Off Duty' },
                      { value: 'on_leave', label: 'On Leave' },
                    ]}
                  />
                ),
              },
              {
                key: 'phone',
                header: 'Phone',
                render: (u) => <span className="text-xs text-muted-foreground">{u.phone || '—'}</span>,
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (u) => (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedStaffForDetail(u)}
                      className="p-1.5 rounded text-primary hover:bg-primary/10 transition-colors"
                      title="View Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {currentUser?.role === ROLES.OWNER && (
                      <button
                        type="button"
                        onClick={() => setEditingUser({ ...u })}
                        className="p-1.5 rounded text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors"
                        title="Edit Employee"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {currentUser?.role === ROLES.OWNER && (u._id || u.id) !== (currentUser?._id || currentUser?.id) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(u._id || u.id, u.name)}
                        className="p-1.5 rounded text-destructive hover:bg-destructive/10 transition-colors"
                        title="Delete User"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((u) => (
            <div
              key={u._id || u.id}
              className="rounded-xl border border-border bg-card p-4 shadow-sm flex flex-col justify-between hover:border-primary/40 transition-colors"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                    alt={u.name}
                    className="h-12 w-12 rounded-full object-cover border border-border"
                  />
                  <div>
                    <h3 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                      {u.name}
                      {u.id === currentUser?.id && (
                        <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-normal">
                          You
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-muted-foreground">{u.employeeId}</p>
                  </div>
                </div>

                <CommonBadge variant={roleBadgeVariant[u.role] || 'secondary'}>
                  {ROLE_LABELS[u.role] || u.role}
                </CommonBadge>
              </div>

              <div className="mt-4 space-y-2 text-xs text-muted-foreground border-t border-border/60 pt-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground/70" />
                  <span className="truncate">{u.email}</span>
                </div>
                {u.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground/70" />
                    <span>{u.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Shield className="h-3.5 w-3.5 text-muted-foreground/70" />
                  <span>Dept: {u.department || 'Operations'}</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground/70">Availability:</span>
                  <CommonSelect
                    value={u.availabilityStatus || 'available'}
                    disabled={
                      (currentUser?.role !== ROLES.OWNER && currentUser?.role !== ROLES.SUPERVISOR) ||
                      updateAvailabilityMutation.isPending
                    }
                    onChange={async (e) => {
                      try {
                        await updateAvailabilityMutation.mutateAsync({
                          id: u._id || u.id,
                          data: { availabilityStatus: e.target.value },
                        })
                      } catch {
                        /* error toast handled globally by axiosInstance */
                      }
                    }}
                    selectClassName={`!py-1 !text-xs ${
                      availabilityTones[u.availabilityStatus || 'available'] || availabilityTones.available
                    }`}
                    options={[
                      { value: 'available', label: 'Available' },
                      { value: 'busy', label: 'Busy' },
                      { value: 'off_duty', label: 'Off Duty' },
                      { value: 'on_leave', label: 'On Leave' },
                    ]}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedStaffForDetail(u)}
                  className="w-full mt-2 pt-2 border-t border-border/50 text-[11px] font-semibold text-primary hover:text-primary-hover flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View Staff Details & Assigned History
                </button>
              </div>
            </div>

            {/* Actions (Owner Only) */}
            {currentUser?.role === ROLES.OWNER && (
              <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                <div className="flex-1">
                  <CommonSelect
                    value={u.role}
                    disabled={
                      (u._id || u.id) === (currentUser?._id || currentUser?.id) ||
                      assignRoleMutation.isPending
                    }
                    onChange={async (e) => {
                      try {
                        await assignRoleMutation.mutateAsync({
                          id: u._id || u.id,
                          data: { role: e.target.value },
                        })
                      } catch {
                        /* error toast handled globally by axiosInstance */
                      }
                    }}
                    selectClassName="!py-1 !text-xs"
                    options={[
                      { value: ROLES.OWNER, label: 'Owner' },
                      { value: ROLES.SUPERVISOR, label: 'Supervisor' },
                      { value: ROLES.FO, label: 'Front Office' },
                      { value: ROLES.HK, label: 'Housekeeping' },
                    ]}
                  />
                </div>

                {(u._id || u.id) !== (currentUser?._id || currentUser?.id) && (
                  <button
                    onClick={() => handleDelete(u._id || u.id, u.name)}
                    className="p-1.5 rounded text-destructive hover:bg-destructive/10 transition-colors"
                    title="Delete User"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
            </div>
          ))}
        </div>
      )}

      <CommonPagination
        page={page}
        pageSize={pageSize}
        total={totalUsers}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />

      <AddEmployeeModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddUser={handleAddUser}
      />

      <CommonModal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit Employee"
      >
        {editingUser && (
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <CommonInput
              label="Full Name"
              value={editingUser.name || ''}
              onChange={(e) => setEditingUser((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
            <CommonInput
              label="Email Address"
              type="email"
              value={editingUser.email || ''}
              onChange={(e) => setEditingUser((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
            <CommonInput
              label="Phone Number"
              value={editingUser.phone || ''}
              onChange={(e) => setEditingUser((prev) => ({ ...prev, phone: e.target.value }))}
            />
            <div className="flex justify-end gap-2 pt-2">
              <CommonButton type="button" variant="secondary" onClick={() => setEditingUser(null)}>
                Cancel
              </CommonButton>
              <CommonButton type="submit" loading={updateUserMutation.isPending}>
                Save Changes
              </CommonButton>
            </div>
          </form>
        )}
      </CommonModal>

      {/* Staff Detail & Work History Drawer (APK: StaffDetailScreen) */}
      {selectedStaffForDetail && (
        <CommonDrawer
          open={Boolean(selectedStaffForDetail)}
          onClose={() => setSelectedStaffForDetail(null)}
          title={`Staff Profile: ${selectedStaffForDetail.name}`}
          description={`${selectedStaffForDetail.employeeId} · ${ROLE_LABELS[selectedStaffForDetail.role] || selectedStaffForDetail.role}`}
          width="sm:max-w-lg"
          footer={
            <CommonButton
              variant="secondary"
              onClick={() => setSelectedStaffForDetail(null)}
            >
              Close
            </CommonButton>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Header Identity Card */}
            <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface-muted">
              <img
                src={selectedStaffForDetail.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                alt={selectedStaffForDetail.name}
                className="w-12 h-12 rounded-full object-cover border border-border"
              />
              <div className="space-y-0.5">
                <h3 className="font-bold text-sm text-text-primary">{selectedStaffForDetail.name}</h3>
                <span className="text-[11px] text-text-secondary block">
                  {selectedStaffForDetail.email} · {selectedStaffForDetail.phone || 'No phone'}
                </span>
                <span className="text-[10px] font-semibold text-primary uppercase">
                  {selectedStaffForDetail.department || 'Operations'} · Shift: {selectedStaffForDetail.shift || 'Morning'}
                </span>
              </div>
            </div>

            {/* Performance Summary Metrics */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Assigned Rooms</span>
                <span className="text-base font-black text-text-primary mt-0.5 block">
                  {rooms.filter((r) => r.assignedHkId === selectedStaffForDetail.staffId || r.assignedHkId === selectedStaffForDetail.id).length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Completed Daily Tasks</span>
                <span className="text-base font-black text-emerald-600 mt-0.5 block">
                  {tasks.filter((t) => (t.assignedToId === selectedStaffForDetail.staffId || t.assignedToId === selectedStaffForDetail.id) && t.status === 'VERIFIED').length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-border bg-surface-muted">
                <span className="text-[10px] text-text-secondary block">Pending Work Tasks</span>
                <span className="text-base font-black text-amber-600 mt-0.5 block">
                  {tasks.filter((t) => (t.assignedToId === selectedStaffForDetail.staffId || t.assignedToId === selectedStaffForDetail.id) && t.status !== 'VERIFIED').length}
                </span>
              </div>
            </div>

            {/* Assigned Rooms List & Cleaning History */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <BedDouble className="w-3.5 h-3.5 text-primary" />
                Assigned Rooms
              </h4>
              {(() => {
                const staffRooms = rooms.filter(
                  (r) => r.assignedHkId === selectedStaffForDetail.staffId || r.assignedHkId === selectedStaffForDetail.id
                )
                if (staffRooms.length === 0) {
                  return (
                    <div className="p-3 rounded-lg border border-border bg-surface-muted text-xs text-text-secondary">
                      No rooms currently allocated to this staff member.
                    </div>
                  )
                }
                return (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {staffRooms.map((r) => (
                      <div
                        key={r.id}
                        className="p-2 rounded-lg border border-border bg-surface flex items-center justify-between text-xs"
                      >
                        <div>
                          <strong className="text-text-primary">Room {r.number}</strong>
                          <span className="text-[11px] text-text-secondary block">{r.type} · Floor {r.floor}</span>
                        </div>
                        <CommonBadge tone={r.status === 'READY' ? 'success' : 'warning'}>
                          {r.status}
                        </CommonBadge>
                      </div>
                    ))}
                  </div>
                )
              })()}
            </div>

            {/* Assigned Daily Operation Tasks */}
            <div>
              <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-primary" />
                Staff Task History
              </h4>
              {(() => {
                const staffTasks = tasks.filter(
                  (t) => t.assignedToId === selectedStaffForDetail.staffId || t.assignedToId === selectedStaffForDetail.id
                )
                if (staffTasks.length === 0) {
                  return (
                    <div className="p-3 rounded-lg border border-border bg-surface-muted text-xs text-text-secondary">
                      No daily operational tasks assigned to this employee.
                    </div>
                  )
                }
                return (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {staffTasks.map((t) => (
                      <div
                        key={t.id}
                        className="p-2 rounded-lg border border-border bg-surface flex items-center justify-between text-xs"
                      >
                        <div>
                          <strong className="text-text-primary">{t.title}</strong>
                          <span className="text-[11px] text-text-secondary block">Due: {t.dueTime || '14:00'} · {t.category}</span>
                        </div>
                        <CommonBadge tone={t.status === 'VERIFIED' ? 'success' : 'neutral'}>
                          {t.status}
                        </CommonBadge>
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
