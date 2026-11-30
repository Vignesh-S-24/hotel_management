import { useState } from 'react'
import {
  Users as UsersIcon,
  UserPlus,
  Shield,
  Mail,
  Phone,
  Trash2,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS, ROLES } from '../../utils/constants'
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'

export default function UsersPage() {
  const { user: currentUser, users, addUser, updateUserRole, deleteUser } = useAuth()
  const toast = useToast()

  const [showAddModal, setShowAddModal] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState(ROLES.HK)
  const [department, setDepartment] = useState('Housekeeping')
  const [filterRole, setFilterRole] = useState('all')

  const roleBadgeVariant = {
    [ROLES.OWNER]: 'default',
    [ROLES.SUPERVISOR]: 'info',
    [ROLES.FO]: 'warning',
    [ROLES.HK]: 'success',
  }

  const handleAddUser = (e) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      toast.error('Please fill in name and email')
      return
    }

    addUser({
      name: name.trim(),
      email: email.trim(),
      employeeId: employeeId.trim() || `TR-${Math.floor(100 + Math.random() * 900)}`,
      phone: phone.trim() || '+91 98400 00000',
      role,
      department: department.trim() || (role === ROLES.HK ? 'Housekeeping' : role === ROLES.FO ? 'Front Office' : 'Operations'),
      title: ROLE_LABELS[role] || role,
    })

    toast.success(`User ${name} added successfully!`)
    setShowAddModal(false)
    setName('')
    setEmail('')
    setEmployeeId('')
    setPhone('')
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
        <form onSubmit={handleAddUser} className="space-y-4">
          <CommonInput
            label="Full Name"
            placeholder="e.g. Anand Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <CommonInput
            label="Email Address"
            type="email"
            placeholder="e.g. anand@thairesidency.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <CommonInput
              label="Employee ID"
              placeholder="e.g. TR-405"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            />
            <CommonInput
              label="Phone Number"
              placeholder="+91 98400 12345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <CommonSelect
              label="System Role"
              value={role}
              onChange={(val) => setRole(val)}
              options={[
                { value: ROLES.HK, label: 'Housekeeping (HK)' },
                { value: ROLES.FO, label: 'Front Office (FO)' },
                { value: ROLES.SUPERVISOR, label: 'Supervisor' },
                { value: ROLES.OWNER, label: 'Hotel Owner' },
              ]}
            />
            <CommonInput
              label="Department"
              placeholder="e.g. Housekeeping"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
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
    </div>
  )
}
