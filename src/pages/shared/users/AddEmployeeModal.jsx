import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { CheckCircle2 } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { ROLES } from '../../../utils/constants'

const addUserSchema = yup.object({
  employeeId: yup.string().trim().required('Employee ID is required'),
  name: yup.string().trim().required('Full name is required').min(2, 'Name must be at least 2 characters'),
  email: yup.string().trim().required('Email address is required').email('Enter a valid email address'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  phone: yup
    .string()
    .trim()
    .required('Phone number is required')
    .matches(/^\d{10}$/, 'Phone number must be 10 digits'),
  role: yup.string().required('Role is required'),
})

export default function AddEmployeeModal({ open, onClose, onAddUser }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(addUserSchema),
    defaultValues: {
      employeeId: '',
      name: '',
      email: '',
      password: '',
      phone: '',
      role: ROLES.OWNER,
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        employeeId: '',
        name: '',
        email: '',
        password: '',
        phone: '',
        role: ROLES.OWNER,
      })
    }
  }, [open, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onAddUser(data)
    if (ok) {
      reset()
      onClose()
    }
  }

  return (
    <CommonModal open={open} onClose={onClose} title="Add New Employee">
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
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
                placeholder="e.g. 1234"
                {...field}
                error={errors.employeeId?.message}
                required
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
                required
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="password"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Password"
                type="password"
                placeholder="Min. 6 characters"
                {...field}
                error={errors.password?.message}
                required
              />
            )}
          />
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="System Role"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.role?.message}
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

        <div className="flex justify-end gap-2 pt-3 border-t border-border">
          <CommonButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" icon={CheckCircle2} loading={isSubmitting}>
            Create Account
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
