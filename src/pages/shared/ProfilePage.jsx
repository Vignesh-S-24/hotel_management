import { useState, useEffect, useRef } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useSearchParams } from 'react-router-dom'
import {
  User,
  Mail,
  Phone,
  Shield,
  Key,
  Calendar,
  Building,
  Save,
  Camera,
  Users,
  BadgeCheck,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS, ROLES } from '../../utils/constants'
import { toast } from 'react-toastify'
import CommonButton from '../../components/common/CommonButton'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonTable from '../../components/common/CommonTable'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
const MAX_IMAGE_SIZE_MB = 2

export default function ProfilePage() {
  const { user, users = [], addUser, updateProfile, changePassword } = useAuth()
const [searchParams] = useSearchParams()
  const fileInputRef = useRef(null)
  const [showAddUserModal, setShowAddUserModal] = useState(false)
  const [isCreatingUser, setIsCreatingUser] = useState(false)

  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get('tab')
    return tabParam === 'settings' || tabParam === 'users' ? tabParam : 'profile'
  })

  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam === 'settings' || tabParam === 'users') {
      setActiveTab(tabParam)
    }
  }, [searchParams])
  const [avatar, setAvatar] = useState(user?.avatar || '')

  // Sync avatar if user updates
  useEffect(() => {
    if (user?.avatar) {
      setAvatar(user.avatar)
    }
  }, [user?.avatar])

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 1. File Type Validation
    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      toast.error('Invalid Image Type')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    // 2. File Size Validation (<= 2MB)
    const fileSizeMB = file.size / (1024 * 1024)
    if (fileSizeMB > MAX_IMAGE_SIZE_MB) {
      toast.error('File Too Large')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    // Read and convert to base64 data URL
    const reader = new FileReader()
    reader.onload = () => {
      const base64Url = reader.result
      setAvatar(base64Url)
      if (updateProfile) {
        updateProfile({ avatar: base64Url })
      }
      toast.success('Photo Uploaded')
    }
    reader.onerror = () => {
      toast.error('Upload Error')
    }
    reader.readAsDataURL(file)
  }

  const handleRemovePhoto = () => {
    setAvatar('')
    if (updateProfile) {
      updateProfile({ avatar: '' })
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
    toast.info('Photo Removed')
  }

  const profileSchema = yup.object({
    name: yup.string().trim().required('Full name is required').min(2, 'Name must be at least 2 characters'),
    email: yup.string().trim().required('Email address is required').email('Enter a valid email address'),
    phone: yup
      .string()
      .trim()
      .required('Phone number is required')
      .matches(/^\d{10}$/, 'Phone number must be exactly 10 digits'),
  })

  const {
    control,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    resolver: yupResolver(profileSchema),
    mode: 'onChange',
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: (user?.phone || '9840123456').replace(/\D/g, '').slice(-10),
    },
  })

  const onSaveProfile = (data) => {
    if (updateProfile) {
      updateProfile({ name: data.name, email: data.email, phone: data.phone, avatar })
    }
    toast.success('Profile Updated')
  }

  const passwordSchema = yup.object({
    currentPassword: yup.string().required('Current password is required'),
    newPassword: yup.string().required('New password is required').min(6, 'New password must be at least 6 characters'),
    confirmPassword: yup
      .string()
      .required('Please confirm your new password')
      .oneOf([yup.ref('newPassword')], 'Passwords do not match'),
  })

  const passwordForm = useForm({
    resolver: yupResolver(passwordSchema),
    mode: 'onChange',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const onSavePassword = async (data) => {
    const res = await changePassword(data.currentPassword, data.newPassword)
    if (!res.ok) return
    passwordForm.reset()
  }

  const addUserSchema = yup.object({
    employeeId: yup.string().trim().required('Employee ID is required'),
    name: yup.string().trim().required('Full name is required').min(2, 'Enter at least 2 characters'),
    email: yup
      .string()
      .trim()
      .required('Email address is required')
      .matches(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address'),
    password: yup.string().required('Password is required').min(6, 'Minimum 6 characters'),
    role: yup.string().required('Role is required'),
    phone: yup
      .string()
      .trim()
      .required('Phone number is required')
      .matches(/^\d{10}$/, 'Phone number must be exactly 10 digits'),
  })

  const addUserForm = useForm({
    resolver: yupResolver(addUserSchema),
    mode: 'onChange',
    defaultValues: {
      employeeId: '',
      name: '',
      email: '',
      password: '',
      role: ROLES.OWNER,
      phone: '',
    },
  })

  const onSaveAddUser = async (data) => {
    setIsCreatingUser(true)
    try {
      await addUser({
        employeeId: data.employeeId.trim(),
        name: data.name.trim(),
        email: data.email.trim(),
        password: data.password,
        role: data.role,
        phone: data.phone.trim(),
        title: ROLE_LABELS[data.role] || data.role,
      })
      setShowAddUserModal(false)
      addUserForm.reset()
    } catch {
      /* error toast handled globally by axiosInstance */
    } finally {
      setIsCreatingUser(false)
    }
  }


  return (
    <div className="space-y-3 w-full">
      {/* Hidden file input with strict type accept */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={handleImageFileChange}
      />

      {/* Header Profile Banner */}
      <div className="!mt-0 bg-surface rounded-2xl border border-border p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative group">
            {avatar ? (
              <img
                src={avatar}
                alt={user?.name || 'User'}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-primary/20 shadow-md"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-primary to-blue-400 text-white flex items-center justify-center text-3xl font-black shadow-md">
                {user?.name?.charAt(0) || 'U'}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-surface border border-border text-primary hover:bg-primary hover:text-white shadow-md transition-all group-hover:scale-105"
              title="Upload new profile photo (JPG, PNG, WebP)"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">
                {user?.name || 'Authorized Staff'}
              </h1>
              <CommonBadge tone="primary" dot>
                {ROLE_LABELS[user?.role] || user?.role?.toUpperCase()}
              </CommonBadge>
            </div>
            <p className="text-xs text-text-secondary flex items-center gap-2">
              <Building className="w-3.5 h-3.5" />
              Thai Residency – Centralized Hotel Operations
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary pt-0.5">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Employee ID: <strong className="text-text-primary">{user?.employeeId || user?.staffId || 'TR-EMP-001'}</strong>
              </span>
              <span className="text-border">•</span>
              <span className="text-[11px] text-text-muted">
                Supported formats: <strong className="text-text-secondary">JPG, PNG, WebP (Max 2MB)</strong>
              </span>
            </div>

            {avatar && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-500 hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  Remove photo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="border-b border-[#E2E8F0] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`pb-3 pt-1 flex items-center gap-2 text-sm font-bold transition-all border-b-2 ${
            activeTab === 'profile'
              ? 'border-primary text-primary'
              : 'border-transparent text-[#64748B] hover:text-text-primary hover:border-slate-300'
          }`}
        >
          <User className="w-4 h-4" />
          My Profile & Security
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`pb-3 pt-1 flex items-center gap-2 text-sm font-bold transition-all border-b-2 ${
            activeTab === 'users'
              ? 'border-primary text-primary'
              : 'border-transparent text-[#64748B] hover:text-text-primary hover:border-slate-300'
          }`}
        >
          <Users className="w-4 h-4" />
          Employees & Roles
          <span
            className={`ml-1 text-[11px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'users'
                ? 'bg-primary/10 text-primary'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {users.length}
          </span>
        </button>
      </div>

      {activeTab === 'profile' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Details Form */}
          <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
            <div className="border-b border-border pb-3">
              <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Personal Information
              </h2>
              <p className="text-xs text-text-secondary">Update your contact information.</p>
            </div>

            <form onSubmit={handleProfileSubmit(onSaveProfile)} className="space-y-4">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <CommonInput
                    label="Full Name"
                    required
                    {...field}
                    error={profileErrors.name?.message}
                    icon={User}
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
                    required
                    {...field}
                    error={profileErrors.email?.message}
                    icon={Mail}
                  />
                )}
              />

              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <CommonInput
                    label="Phone Number"
                    type="tel"
                    required
                    value={field.value}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10)
                      field.onChange(val)
                    }}
                    onBlur={field.onBlur}
                    maxLength={10}
                    error={profileErrors.phone?.message}
                    icon={Phone}
                  />
                )}
              />

              <div className="pt-2">
                <CommonButton type="submit" icon={Save} size="md">
                  Save Changes
                </CommonButton>
              </div>
            </form>
          </div>

          {/* Security & Password */}
          <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm space-y-4">
            <div className="border-b border-border pb-3">
              <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <Key className="w-4 h-4 text-primary" />
                Change Password
              </h2>
              <p className="text-xs text-text-secondary">Keep your system access credentials safe.</p>
            </div>

            <form onSubmit={passwordForm.handleSubmit(onSavePassword)} noValidate className="space-y-4">
              <Controller
                name="currentPassword"
                control={passwordForm.control}
                render={({ field }) => (
                  <CommonInput
                    label="Current Password"
                    type="password"
                    required
                    {...field}
                    error={passwordForm.formState.errors.currentPassword?.message}
                    placeholder="••••••••"
                  />
                )}
              />

              <Controller
                name="newPassword"
                control={passwordForm.control}
                render={({ field }) => (
                  <CommonInput
                    label="New Password"
                    type="password"
                    required
                    {...field}
                    error={passwordForm.formState.errors.newPassword?.message}
                    placeholder="Min. 6 characters"
                  />
                )}
              />

              <Controller
                name="confirmPassword"
                control={passwordForm.control}
                render={({ field }) => (
                  <CommonInput
                    label="Confirm New Password"
                    type="password"
                    required
                    {...field}
                    error={passwordForm.formState.errors.confirmPassword?.message}
                    placeholder="Re-enter new password"
                  />
                )}
              />

              <div className="pt-2">
                <CommonButton type="submit" variant="secondary" icon={Shield} size="md">
                  Update Password
                </CommonButton>
              </div>
            </form>
          </div>
        </div>
      ) : activeTab === 'users' ? (
        /* Employees & Roles View */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-text flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Employees & User Roles
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-text-secondary bg-surface-muted border border-border px-3 py-1 rounded-full shrink-0">
                {users.length} Employee{users.length !== 1 ? 's' : ''}
              </span>
              <CommonButton
                size="md"
                icon={UserPlus}
                onClick={() => setShowAddUserModal(true)}
              >
                Add User
              </CommonButton>
            </div>
          </div>

          <CommonTable
            caption="Employee list"
            rowKey="id"
            columns={[
              {
                key: 'name',
                header: 'Employee',
                primary: true,
                render: (u) => (
                  <div className="flex items-center gap-3">
                    {u.avatar ? (
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="w-9 h-9 rounded-full object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                        {u.name?.charAt(0) || 'U'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-text-primary truncate">{u.name}</div>
                      <div className="text-[11px] text-text-muted truncate">{u.title}</div>
                    </div>
                  </div>
                ),
              },
              {
                key: 'employeeId',
                header: 'Employee ID',
                render: (u) => (
                  <span className="font-mono text-xs text-text-secondary">{u.employeeId}</span>
                ),
              },
              {
                key: 'department',
                header: 'Department',
                render: (u) => (
                  <span className="text-xs text-text-primary">{u.department}</span>
                ),
              },
              {
                key: 'role',
                header: 'Role',
                render: (u) => (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary uppercase tracking-wide">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                ),
              },
              {
                key: 'email',
                header: 'Email',
                render: (u) => (
                  <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{u.email}</span>
                  </span>
                ),
              },
              {
                key: 'phone',
                header: 'Phone',
                mobile: false,
                render: (u) => (
                  <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    {u.phone}
                  </span>
                ),
              },
            ]}
            rows={users}
          />
        </div>
      ) : null}

      {/* Add User Modal */}
      <CommonModal
        open={showAddUserModal}
        onClose={() => { setShowAddUserModal(false); addUserForm.reset() }}
        title="Add New User"
      >
        <form onSubmit={addUserForm.handleSubmit(onSaveAddUser)} noValidate className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="employeeId"
              control={addUserForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Employee ID"
                  placeholder="Enter ID"
                  {...field}
                  error={addUserForm.formState.errors.employeeId?.message}
                  required
                />
              )}
            />
            <Controller
              name="name"
              control={addUserForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Full Name"
                  placeholder="Enter full name"
                  {...field}
                  error={addUserForm.formState.errors.name?.message}
                  required
                />
              )}
            />
          </div>

          <Controller
            name="email"
            control={addUserForm.control}
            render={({ field }) => (
              <CommonInput
                label="Email Address"
                type="email"
                placeholder="name@thairesidency.com"
                {...field}
                error={addUserForm.formState.errors.email?.message}
                required
              />
            )}
          />

          <Controller
            name="password"
            control={addUserForm.control}
            render={({ field }) => (
              <CommonInput
                label="Password"
                type="password"
                placeholder="Min. 6 characters"
                {...field}
                error={addUserForm.formState.errors.password?.message}
                required
              />
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <Controller
              name="role"
              control={addUserForm.control}
              render={({ field }) => (
                <CommonSelect
                  label="Role"
                  required
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  error={addUserForm.formState.errors.role?.message}
                  options={[
                    { value: ROLES.OWNER, label: 'Owner (Admin)' },
                    { value: ROLES.SUPERVISOR, label: 'Supervisor' },
                    { value: ROLES.FO, label: 'Front Office (FO)' },
                    { value: ROLES.HK, label: 'Housekeeping (HK)' },
                  ]}
                />
              )}
            />
            <Controller
              name="phone"
              control={addUserForm.control}
              render={({ field }) => (
                <CommonInput
                  label="Phone Number"
                  placeholder="10-digit number"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onBlur={field.onBlur}
                  maxLength={10}
                  error={addUserForm.formState.errors.phone?.message}
                  required
                />
              )}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <CommonButton
              type="button"
              variant="secondary"
              disabled={isCreatingUser}
              onClick={() => { setShowAddUserModal(false); addUserForm.reset() }}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="primary"
              icon={UserPlus}
              loading={isCreatingUser}
            >
              {isCreatingUser ? 'Creating...' : 'Create User'}
            </CommonButton>
          </div>
        </form>
      </CommonModal>
    </div>
  )
}
