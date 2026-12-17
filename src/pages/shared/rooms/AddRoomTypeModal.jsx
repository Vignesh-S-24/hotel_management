import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const schema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Room type name is required')
    .max(60, 'Room type name must be 60 characters or fewer'),
  description: yup.string().trim().max(500, 'Description must be 500 characters or fewer'),
  isActive: yup.string().oneOf(['true', 'false']),
})

const toFormValues = (roomType) => ({
  name: roomType?.label || roomType?.name || '',
  description: roomType?.description || '',
  isActive: roomType?.isActive === false ? 'false' : 'true',
})

/** Creates a room type, or edits the one passed as `roomType`. */
export default function AddRoomTypeModal({ open, onClose, onSubmitRoomType, roomType = null, loading = false }) {
  const isEdit = Boolean(roomType)
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: toFormValues(roomType),
  })

  useEffect(() => {
    if (open) {
      reset(toFormValues(roomType))
    }
  }, [open, roomType, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onSubmitRoomType(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit room type' : 'Add room type'}
      description={isEdit ? 'Update this room category.' : 'Define a new room category for your property.'}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <CommonInput
          label="Room type name"
          required
          placeholder="e.g. Presidential Suite"
          error={errors.name?.message}
          {...register('name')}
        />

        <CommonInput
          label="Description"
          multiline
          rows={3}
          placeholder="Optional amenities or notes for this room type..."
          error={errors.description?.message}
          {...register('description')}
        />

        {isEdit && (
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Status"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                options={[
                  { value: 'true', label: 'Active' },
                  { value: 'false', label: 'Inactive' },
                ]}
              />
            )}
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={loading}>
            {isEdit ? 'Save changes' : 'Save room type'}
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
