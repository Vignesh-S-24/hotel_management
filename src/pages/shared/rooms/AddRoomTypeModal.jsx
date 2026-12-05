import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const schema = yup.object({
  name: yup.string().trim().required('Room type name is required'),
  description: yup.string().trim(),
})

export default function AddRoomTypeModal({ open, onClose, onSubmitRoomType }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: '', description: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ name: '', description: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSubmitRoomType(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Add room type"
      description="Define a new room category for your property."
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

        <div className="flex justify-end gap-2 pt-2">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Save room type
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
