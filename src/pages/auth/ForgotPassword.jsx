import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Link } from 'react-router-dom'
import { ArrowLeft, MailCheck } from 'lucide-react'
import CommonButton from '../../components/common/CommonButton'
import CommonInput from '../../components/common/CommonInput'
import { useForgotPassword } from '../../hooks/auth/useAuthHooks'

const schema = yup.object({ identifier: yup.string().trim().required('Email or Employee ID is required') })

export default function ForgotPassword() {
  const forgotPasswordMutation = useForgotPassword()
  const [result, setResult] = useState(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema) })

  const onSubmit = async ({ identifier }) => {
    try {
      const res = await forgotPasswordMutation.mutateAsync({ identifier })
      const payload = res?.data || res || {}
      setResult({ ...payload, email: payload.email || identifier })
    } catch (err) {
      setError('identifier', { message: err?.response?.data?.message || 'Failed to send reset link' })
    }
  }

  if (result) {
    // The API may return the token directly (dev) or only email it (production).
    const resetToken = result.token || result.resetToken || result.data?.token || result.data?.resetToken
    return (
      <div>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
          <MailCheck className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-text-primary">Reset request sent</h2>
        <p className="mt-2 text-sm text-text-secondary">
          {resetToken ? 'Use the link below to set a new password for' : 'Check your email for a link to reset the password for'}{' '}
          <strong className="text-text-primary">{result.email}</strong>.
        </p>
        <div className="mt-6 space-y-3">
          {resetToken && (
            <CommonButton to={`/reset-password?token=${encodeURIComponent(resetToken)}`} fullWidth size="lg">
              Open reset link
            </CommonButton>
          )}
          <CommonButton to="/login" variant="secondary" fullWidth size="lg" icon={ArrowLeft}>
            Back to sign in
          </CommonButton>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight text-text-primary">
        Forgot password?
      </h2>
      <p className="mt-2 text-sm text-text-secondary leading-relaxed">
        Enter your email or Employee ID and we will send a reset link to your registered email.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <CommonInput
          label="Email or Employee ID"
          placeholder="Email or TR-001"
          error={errors.identifier?.message}
          {...register('identifier')}
        />
        <CommonButton type="submit" fullWidth size="lg" loading={isSubmitting}>
          Send reset link
        </CommonButton>
      </form>

      <div className="mt-5 text-center">
        <Link
          to="/login"
          className="text-xs font-semibold text-primary underline hover:text-primary-hover"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}
