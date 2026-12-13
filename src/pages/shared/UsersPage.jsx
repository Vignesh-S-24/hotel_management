import { useState } from 'react'
import { useDebounce } from '../../hooks/useDebounce'
import {
  Users as UsersIcon,
  UserPlus,
  Shield,
  Mail,
  Phone,
  Trash2,
  Eye,
  LayoutGrid,
  Table as TableIcon,
  Pencil,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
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
import CommonActionMenu from '../../components/common/CommonActionMenu'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonSearch from '../../components/common/CommonSearch'
import CommonTable from '../../components/common/CommonTable'
import CommonPagination from '../../components/common/CommonPagination'
import { Skeleton } from '../../components/common/CommonLoader'
import AddEmployeeModal from './users/AddEmployeeModal'
import UserDetails from './users/UserDetails'

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [viewMode, setViewMode] = useState('table')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [deletingUser, setDeletingUser] = useState(null)
  const [selectedStaffForDetail, setSelectedStaffForDetail] = useState(null)
  const [filterRole, setFilterRole] = useState('all')
  const [search, setSearch] = useState('')
  const [filterAvailability, setFilterAvailability] = useState('')
  const [filterActive, setFilterActive] = useState('')
  const [sort, setSort] = useState('createdAt:desc')
  const debouncedSearch = useDebounce(search, 400)
  const [sortBy, sortOrder] = sort.split(':')

  // Any filter change goes back to page 1.
  const withReset = (setter) => (value) => {
    setter(value)
    setPage(1)
  }
  const hasFilters = Boolean(search || filterAvailability || filterActive || filterRole !== 'all')
  const clearFilters = () => {
    setSearch('')
    setFilterAvailability('')
    setFilterActive('')
    setFilterRole('all')
    setPage(1)
  }

  // GET /users?page&limit&sortBy&sortOrder&search&role&isActive&availabilityStatus
  const { data: usersRes, isLoading } = useUsers({
    page,
    limit: pageSize,
    sortBy,
    sortOrder,
    search: debouncedSearch,
    role: filterRole !== 'all' ? filterRole : '',
    isActive: filterActive,
    availabilityStatus: filterAvailability,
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

  const handleDelete = (id, userName) => {
    if (id === (currentUser?._id || currentUser?.id)) {
      toast.error('You cannot delete your own account.')
      return
    }
    setDeletingUser({ id, name: userName })
  }

  const confirmDelete = async () => {
    if (!deletingUser) return
    try {
      await deleteUserMutation.mutateAsync(deletingUser.id)
      setDeletingUser(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  // Filtering happens on the server; the rows are already the filtered page.
  const filteredUsers = users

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

          {can(currentUser, MODULES.USERS, ACTIONS.CREATE) && (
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
          onClick={() => withReset(setFilterRole)('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            filterRole === 'all'
              ? 'bg-primary text-white font-semibold'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          }`}
        >
          All Users{filterRole === 'all' ? ` (${totalUsers})` : ''}
        </button>
        {Object.entries(ROLE_LABELS).map(([rKey, rLabel]) => {
          return (
            <button
              key={rKey}
              onClick={() => withReset(setFilterRole)(rKey)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                filterRole === rKey
                  ? 'bg-primary text-white font-semibold'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {rLabel}{filterRole === rKey ? ` (${totalUsers})` : ''}
            </button>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <CommonSearch
          value={search}
          onChange={withReset(setSearch)}
          placeholder="Search name, email, employee ID…"
          label="Search users"
          className="lg:max-w-xs lg:flex-1"
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
          <CommonSelect
            aria-label="Availability"
            value={filterAvailability}
            onChange={(e) => withReset(setFilterAvailability)(e.target.value)}
            placeholder="All availability"
            options={[
              { value: 'available', label: 'Available' },
              { value: 'busy', label: 'Busy' },
              { value: 'off_duty', label: 'Off Duty' },
              { value: 'on_leave', label: 'On Leave' },
            ]}
            className="lg:w-44"
          />
          <CommonSelect
            aria-label="Account status"
            value={filterActive}
            onChange={(e) => withReset(setFilterActive)(e.target.value)}
            placeholder="Active & inactive"
            options={[
              { value: 'true', label: 'Active only' },
              { value: 'false', label: 'Inactive only' },
            ]}
            className="lg:w-44"
          />
          <CommonSelect
            aria-label="Sort users"
            value={sort}
            onChange={(e) => withReset(setSort)(e.target.value)}
            options={[
              { value: 'createdAt:desc', label: 'Newest first' },
              { value: 'createdAt:asc', label: 'Oldest first' },
              { value: 'name:asc', label: 'Name A–Z' },
              { value: 'name:desc', label: 'Name Z–A' },
              { value: 'employeeId:asc', label: 'Employee ID' },
            ]}
            className="col-span-2 sm:col-span-1 lg:w-40"
          />
        </div>
        {hasFilters && (
          <CommonButton variant="ghost" size="sm" onClick={clearFilters} className="lg:ml-auto">
            Clear filters
          </CommonButton>
        )}
      </div>

      {/* User Table or Grid View */}
      {viewMode === 'table' ? (
        <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col">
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
                className: 'text-right',
                render: (u) => {
                  const isSelf = (u._id || u.id) === (currentUser?._id || currentUser?.id)
                  return (
                    <div className="flex justify-end">
                      <CommonActionMenu
                        label={`Actions for ${u.name}`}
                        items={[
                          { label: 'View details', icon: Eye, onClick: () => setSelectedStaffForDetail(u) },
                          { label: 'Edit employee', icon: Pencil, hidden: !can(currentUser, MODULES.USERS, ACTIONS.UPDATE), onClick: () => setEditingUser({ ...u }) },
                          {
                            label: 'Delete user',
                            icon: Trash2,
                            tone: 'danger',
                            divider: true,
                            hidden: !can(currentUser, MODULES.USERS, ACTIONS.DELETE) || isSelf,
                            onClick: () => handleDelete(u._id || u.id, u.name),
                          },
                        ]}
                      />
                    </div>
                  )
                },
              },
            ]}
            pagination={{
              page,
              pageSize,
              total: totalUsers,
              onPageChange: setPage,
              onPageSizeChange: (size) => {
                setPageSize(size)
                setPage(1)
              },
            }}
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

                {can(currentUser, MODULES.USERS, ACTIONS.DELETE) && (u._id || u.id) !== (currentUser?._id || currentUser?.id) && (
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

      {viewMode === 'grid' && (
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
      )}

      <AddEmployeeModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddUser={handleAddUser}
      />

      <CommonModal
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        title="Delete Employee"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Are you sure you want to remove <strong className="text-foreground">{deletingUser?.name}</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <CommonButton type="button" variant="secondary" onClick={() => setDeletingUser(null)}>
              Cancel
            </CommonButton>
            <CommonButton
              type="button"
              variant="danger"
              loading={deleteUserMutation.isPending}
              onClick={confirmDelete}
            >
              Delete
            </CommonButton>
          </div>
        </div>
      </CommonModal>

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

      <UserDetails
        user={selectedStaffForDetail}
        onClose={() => setSelectedStaffForDetail(null)}
      />
    </div>
  )
}
