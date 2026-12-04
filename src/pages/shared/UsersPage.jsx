import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import {
  Users as UsersIcon,
  UserPlus,
  Shield,
  Mail,
  Phone,
  Trash2,
  CheckCircle2,
  Eye,
  Clock,
  BedDouble,
  CheckSquare,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { ROLE_LABELS, ROLES } from '../../utils/constants'
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'

export default function UsersPage() {
  const { user: currentUser, users, addUser, updateUserRole, updateUserAvailability, deleteUser } = useAuth()
  const { rooms = [], tasks = [] } = useData()
  const toast = useToast()

  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedStaffForDetail, setSelectedStaffForDetail] = useState(null)
  const [filterRole, setFilterRole] = useState('all')

  const addUserSchema = yup.object({
    name: yup.string().trim().required('Full name is required').min(2, 'Name must be at least 2 characters'),
    email: yup.string().trim().required('Email address is required').email('Enter a valid email address'),
    employeeId: yup.string().trim(),
    phone: yup
      .string()
      .trim()
      .test('ten-digits', 'Phone number must be 10 digits', (val) => !val || /^\d{10}$/.test(val)),
    role: yup.string().required('Role is required'),
    department: yup.string().trim(),
  })

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(addUserSchema),
    defaultValues: {
      name: '',
      email: '',
      employeeId: '',
      phone: '',
      role: ROLES.HK,
      department: 'Housekeeping',
    },
  })

  const roleBadgeVariant = {
    [ROLES.OWNER]: 'default',
    [ROLES.SUPERVISOR]: 'info',
    [ROLES.FO]: 'warning',
    [ROLES.HK]: 'success',
  }

  const availabilityTones = {
    on_duty: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    unavailable: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    on_leave: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
  }

  const handleAddUser = (data) => {
    addUser({
      name: data.name.trim(),
      email: data.email.trim(),
      employeeId: data.employeeId?.trim() || `TR-${Math.floor(100 + Math.random() * 900)}`,
      phone: data.phone?.trim() || '9840000000',
      role: data.role,
      department: data.department?.trim() || (data.role === ROLES.HK ? 'Housekeeping' : data.role === ROLES.FO ? 'Front Office' : 'Operations'),
      title: ROLE_LABELS[data.role] || data.role,
    })

    toast.success(`User ${data.name} added successfully!`)
    setShowAddModal(false)
    reset()
  }

  const handleDelete = (id, userName) => {
    if (id === currentUser?.id) {
      toast.error('You cannot delete your own account.')
      return
    }
    if (window.confirm(`Are you sure you want to remove ${userName}?`)) {
      deleteUser(id)
      toast.success(`${userName} removed from system.`)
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
            <UsersIcon className="h-6 w-6 text-primary" />
            User & Staff Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage employee access, user roles, and system credentials for Thai Residency.
          </p>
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

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterRole('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            filterRole === 'all'
              ? 'bg-primary text-primary-foreground font-semibold'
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
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {rLabel} ({count})
            </button>
          )
        })}
      </div>

      {/* User Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredUsers.map((u) => (
          <div
            key={u.id}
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
                  <select
                    value={u.availability || 'on_duty'}
                    disabled={currentUser?.role !== ROLES.OWNER && currentUser?.role !== ROLES.SUPERVISOR}
                    onChange={(e) => {
                      updateUserAvailability(u.id, e.target.value)
                      toast.success(`Availability updated for ${u.name}`)
                    }}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                      availabilityTones[u.availability || 'on_duty']
                    } bg-background focus:outline-none`}
                  >
                    <option value="on_duty">🟢 On Duty</option>
                    <option value="unavailable">🟡 Unavailable</option>
                    <option value="on_leave">🔴 On Leave</option>
                  </select>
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
                  <select
                    value={u.role}
                    disabled={u.id === currentUser?.id}
                    onChange={(e) => {
                      updateUserRole(u.id, e.target.value)
                      toast.success(`Role updated for ${u.name}`)
                    }}
                    className="w-full text-xs rounded border border-input bg-background px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                  >
                    <option value={ROLES.OWNER}>Owner</option>
                    <option value={ROLES.SUPERVISOR}>Supervisor</option>
                    <option value={ROLES.FO}>Front Office</option>
                    <option value={ROLES.HK}>Housekeeping</option>
                  </select>
                </div>

                {u.id !== currentUser?.id && (
                  <button
                    onClick={() => handleDelete(u.id, u.name)}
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

      {/* Add User Modal */}
      <CommonModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Employee"
      >
        <form onSubmit={handleSubmit(handleAddUser)} noValidate className="space-y-4">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Full Name"
                placeholder="e.g. Anand Sharma"
                {...field}
                error={errors.name?.message}
                required
              />
            )}
          />

          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Email Address"
                type="email"
                placeholder="e.g. anand@thairesidency.com"
                {...field}
                error={errors.email?.message}
                required
              />
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="employeeId"
              control={control}
              render={({ field }) => (
                <CommonInput
                  label="Employee ID"
                  placeholder="e.g. TR-405"
                  {...field}
                  error={errors.employeeId?.message}
                />
              )}
            />
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <CommonInput
                  label="Phone Number"
                  placeholder="10-digit number"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onBlur={field.onBlur}
                  maxLength={10}
                  error={errors.phone?.message}
                />
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <CommonSelect
                  label="System Role"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  error={errors.role?.message}
                  options={[
                    { value: ROLES.HK, label: 'Housekeeping (HK)' },
                    { value: ROLES.FO, label: 'Front Office (FO)' },
                    { value: ROLES.SUPERVISOR, label: 'Supervisor' },
                    { value: ROLES.OWNER, label: 'Hotel Owner' },
                  ]}
                />
              )}
            />
            <Controller
              name="department"
              control={control}
              render={({ field }) => (
                <CommonInput
                  label="Department"
                  placeholder="e.g. Housekeeping"
                  {...field}
                  error={errors.department?.message}
                />
              )}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <CommonButton
              type="button"
              variant="outline"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </CommonButton>
            <CommonButton type="submit" variant="primary" icon={CheckCircle2}>
              Create Account
            </CommonButton>
          </div>
        </form>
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
