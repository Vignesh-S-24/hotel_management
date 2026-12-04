import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { KeyRound, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import thaiLogo from '../../assets/logo/ThaiLogo.svg'

const loginSchema = yup.object({
  identifier: yup.string().trim().required('Email or Employee ID is required'),
  password: yup.string().required('Password is required').min(4, 'Password must be at least 4 characters'),
})

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  })

  const onSubmit = async (data) => {
    setError('')
    setLoading(true)
    const res = await login(data.identifier, data.password)
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
    } else {
      navigate('/app/dashboard')
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="mx-auto flex items-center justify-center mb-4">
          <div className="bg-white rounded-xl px-6 py-3.5 shadow-md border border-white/20 inline-flex items-center justify-center">
            <img
              src={thaiLogo}
              alt="Thai Residency Logo"
              className="h-14 w-32 object-contain"
            />
          </div>
        </div>
        <h1 className="text-2xl font-black text-text tracking-tight">
          THAI RESIDENCY
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Central Task Management & Hotel Operations
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xl mb-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {error && (
            <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
              Email or Employee ID
            </label>
            <div className="relative">
              <Controller
                name="identifier"
                control={control}
                render={({ field }) => (
                  <input
                    type="text"
                    {...field}
                    placeholder="e.g. owner@thairesidency.com or TR-001"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                )}
              />
              <Mail className="w-4 h-4 text-text-muted absolute left-3.5 top-3.5" />
            </div>
            {errors.identifier && (
              <p className="mt-1 text-xs text-rose-500 font-medium">{errors.identifier.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
              Password
            </label>
            <div className="relative">
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...field}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                )}
              />
              <KeyRound className="w-4 h-4 text-text-muted absolute left-3.5 top-3.5" />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-3.5 text-text-muted hover:text-text"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-rose-500 font-medium">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-primary text-white font-semibold text-sm shadow-md hover:bg-primary-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In to Operations'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-between pt-2 text-xs">
            <Link to="/forgot-password" className="font-semibold text-primary hover:underline">
              Forgot password?
            </Link>
            <Link to="/signup" className="font-semibold text-primary hover:underline">
              Create account (Sign Up)
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
