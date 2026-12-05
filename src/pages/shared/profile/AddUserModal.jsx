import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { UserPlus } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { ROLES } from '../../../utils/constants'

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

export default function AddUserModal({ open, onClose, onSaveUser }) {
  const [isCreating, setIsCreating] = useState(false)

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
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

  useEffect(() => {
    if (open) {
      reset({
        employeeId: '',
        name: '',
        email: '',
        password: '',
        role: ROLES.OWNER,
        phone: '',
      })
    }
  }, [open, reset])

  const handleClose = () => {
    reset()
    onClose()
  }

  const handleFormSubmit = async (data) => {
    setIsCreating(true)
    try {
      const ok = await onSaveUser(data)
      if (ok) {
        handleClose()
      }
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <CommonModal open={open} onClose={handleClose} title="Add New User">
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="employeeId"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Employee ID"
                placeholder="Enter ID"
                {...field}
                error={errors.employeeId?.message}
                required
              />
            )}
          />
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Full Name"
                placeholder="Enter full name"
                {...field}
                error={errors.name?.message}
                required
              />
            )}
          />
        </div>

        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Email Address"
              type="email"
              placeholder="name@thairesidency.com"
              {...field}
              error={errors.email?.message}
              required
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
              placeholder="Min. 6 characters"
              {...field}
              error={errors.password?.message}
              required
            />
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Role"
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

        <div className="flex justify-end gap-2 pt-3 border-t border-border">
          <CommonButton type="button" variant="secondary" disabled={isCreating} onClick={handleClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" icon={UserPlus} loading={isCreating}>
            {isCreating ? 'Creating...' : 'Create User'}
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
