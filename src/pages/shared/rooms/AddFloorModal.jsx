import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const EMPTY = { floor: '', name: '' }

export default function AddFloorModal({ open, onClose, onSubmitFloor, existingFloors = [] }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: EMPTY })

  useEffect(() => {
    if (open) reset(EMPTY)
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSubmitFloor({ floor: Number(data.floor), name: data.name.trim() })
    onClose()
  }

  // The API accepts whole floor numbers from 0 to 100.
  const validateFloor = (value) => {
    const text = value.trim()
    if (!/^\d+$/.test(text) || Number(text) > 100) return 'Enter a whole number from 0 to 100'
    if (existingFloors.includes(Number(text))) return `Floor ${Number(text)} already exists`
    return true
  }

  return (
    <CommonModal open={open} onClose={onClose} title="Add floor" description="Add a floor or property for your rooms.">
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <CommonInput
          label="Floor number"
          required
          inputMode="numeric"
          placeholder="e.g. 5"
          error={errors.floor?.message}
          {...register('floor', { required: 'Floor number is required', validate: validateFloor })}
        />

        <CommonInput
          label="Property / floor name"
          placeholder="e.g. Annex Block"
          hint="Optional. Shown instead of the floor number."
          error={errors.name?.message}
          {...register('name', { maxLength: { value: 60, message: 'Name must be 60 characters or fewer' } })}
        />

        <div className="flex justify-end gap-2 pt-2">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Save floor
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
