import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { IdCard, Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import CommonButton from '../../components/common/CommonButton'
import CommonInput from '../../components/common/CommonInput'

const loginSchema = yup.object({
  identifier: yup.string().trim().required('Employee ID or email is required'),
  password: yup.string().required('Password is required').min(4, 'Password must be at least 4 characters'),
})

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rememberMe, setRememberMe] = useState(true)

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
    <div>
      <h2 className="hidden lg:block text-2xl font-bold text-text-primary tracking-tight">
        Sign in
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="lg:mt-6 space-y-4">
        {error && (
          <div className="p-3 text-xs bg-error-soft border border-error/20 text-error rounded-lg">
            {error}
          </div>
        )}

        <Controller
          name="identifier"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Employee ID / Email"
              icon={IdCard}
              placeholder="owner@thairesidency.com or TR-001"
              {...field}
              error={errors.identifier?.message}
            />
          )}
        />

        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Password"
              type="password"
              icon={Lock}
              autoComplete="current-password"
              placeholder="Enter password"
              {...field}
              error={errors.password?.message}
            />
          )}
        />

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-text-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
            />
            <span>Remember me</span>
          </label>

          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-primary hover:text-primary-hover hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        <CommonButton
          type="submit"
          fullWidth
          size="lg"
          loading={loading}
          className="py-3 rounded-xl font-bold shadow-sm"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </CommonButton>
      </form>
    </div>
  )
}
