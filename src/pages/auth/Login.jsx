import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '../../context/AuthContext'
import CommonButton from '../../components/common/CommonButton'
import CommonInput from '../../components/common/CommonInput'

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
    <div>
      <h2 className="text-2xl font-bold text-text-primary tracking-tight">
        Sign in
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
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
              label="Email or Employee ID"
              placeholder="owner@thairesidency.com or TR-001"
              {...field}
              error={errors.identifier?.message}
            />
          )}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-sm font-medium text-text-primary">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="hidden lg:inline text-xs font-semibold text-primary underline hover:text-primary-hover"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={errors.password ? 'true' : undefined}
                  className="field-control pr-16"
                  {...field}
                />
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-1.5 right-1.5 px-3 border-l border-border text-xs font-semibold text-text-primary hover:text-primary transition-colors"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {errors.password && (
            <p role="alert" className="mt-1 text-xs text-error">
              {errors.password.message}
            </p>
          )}
        </div>

        <CommonButton type="submit" fullWidth size="lg" loading={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </CommonButton>

        <div className="pt-2 text-center lg:hidden">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-primary underline hover:text-primary-hover"
          >
            Forgot password?
          </Link>
        </div>
      </form>
    </div>
  )
}
