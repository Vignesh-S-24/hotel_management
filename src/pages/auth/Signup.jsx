import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { KeyRound, Mail, User, IdCard, Phone, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { ROLES } from '../../utils/constants'
import { useCreateUser } from '../../hooks/auth/useAuthHooks'
import CommonSelect from '../../components/common/CommonSelect'
import thaiLogo from '../../assets/logo/ThaiLogo.svg'

const signupSchema = yup.object({
  employeeId: yup.string().trim().required('Employee ID is required'),
  name: yup.string().trim().required('Full name is required').min(2, 'Enter at least 2 characters'),
  email: yup
    .string()
    .trim()
    .required('Email address is required')
    .matches(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address (e.g. name@domain.com)'),
  password: yup.string().required('Password is required').min(6, 'Minimum 6 characters'),
  role: yup.string().required('Role is required'),
  phone: yup
    .string()
    .trim()
    .required('Phone number is required')
    .matches(/^\d{10}$/, 'Phone number must be exactly 10 digits'),
})

export default function Signup() {
  const navigate = useNavigate()
const { mutateAsync: createUserMutate, isPending } = useCreateUser()
  const [showPassword, setShowPassword] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(signupSchema),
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

  const onSubmit = async (data) => {
    try {
      await createUserMutate({
        employeeId: data.employeeId.trim(),
        name: data.name.trim(),
        email: data.email.trim(),
        password: data.password,
        role: data.role,
        phone: data.phone.trim(),
      })
      navigate('/login')
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-6">
        <div className="mx-auto flex items-center justify-center mb-3">
          <div className="bg-white rounded-xl px-6 py-3 shadow-md border border-white/20 inline-flex items-center justify-center">
            <img src={thaiLogo} alt="Thai Residency Logo" className="h-12 w-28 object-contain" />
          </div>
        </div>
        <h1 className="text-2xl font-black text-text tracking-tight">Create Account</h1>
        <p className="text-sm text-text-muted mt-1">Register staff or owner access</p>
      </div>

      <div className="bg-surface rounded-2xl border border-border p-6 shadow-xl">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                Employee ID *
              </label>
              <div className="relative">
                <Controller
                  name="employeeId"
                  control={control}
                  render={({ field }) => (
                    <input
                      type="text"
                      {...field}
                      placeholder="Enter ID"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  )}
                />
                <IdCard className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
              </div>
              {errors.employeeId && <p className="mt-1 text-xs text-rose-500">{errors.employeeId.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                Full Name *
              </label>
              <div className="relative">
                <Controller
                  name="name"
                  control={control}
                  render={({ field }) => (
                    <input
                      type="text"
                      {...field}
                      placeholder="Enter full name"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  )}
                />
                <User className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
              </div>
              {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
              Email Address *
            </label>
            <div className="relative">
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <input
                    type="email"
                    {...field}
                    placeholder="name@thairesidency.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                )}
              />
              <Mail className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
            </div>
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
              Password *
            </label>
            <div className="relative">
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...field}
                    placeholder="Min. 6 characters"
                    className="w-full pl-9 pr-10 py-2 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                )}
              />
              <KeyRound className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-text-muted hover:text-text"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3 items-start">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                Role *
              </label>
              <Controller
                name="role"
                control={control}
                render={({ field }) => (
                  <CommonSelect
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    error={errors.role?.message}
                    selectClassName="h-[38px] rounded-xl text-sm py-2"
                    options={[
                      { value: ROLES.OWNER, label: 'Owner (Admin)' },
                      { value: ROLES.SUPERVISOR, label: 'Supervisor' },
                      { value: ROLES.FO, label: 'Front Office (FO)' },
                      { value: ROLES.HK, label: 'Housekeeping (HK)' },
                    ]}
                  />
                )}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                Phone *
              </label>
              <div className="relative">
                <Controller
                  name="phone"
                  control={control}
                  render={({ field }) => (
                    <input
                      type="tel"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      onBlur={field.onBlur}
                      maxLength={10}
                      placeholder="10-digit number"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  )}
                />
                <Phone className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
              </div>
              {errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone.message}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-white font-semibold text-sm shadow-md hover:bg-primary-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isPending ? 'Creating Account...' : 'Create Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
