import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const MEAL_TYPE_OPTIONS = [
  { value: 'Breakfast', label: 'Breakfast' },
  { value: 'Lunch', label: 'Lunch' },
  { value: 'Dinner', label: 'Dinner' },
]

const optionalCount = yup
  .number()
  .transform((v, orig) => (orig === '' || orig === null || orig === undefined ? undefined : v))
  .typeError('Must be a number')
  .min(0, 'Cannot be negative')

const mealSchema = yup.object({
  mealDate: yup.string().required('Service date is required'),
  mealType: yup.string().required('Meal session is required'),
  customersServed: yup.number().typeError('Must be a number').required('Customer count is required').min(0, 'Cannot be negative'),
  roomGuestsCount: optionalCount,
  walkInCount: optionalCount,
  mealRemarks: yup.string().trim(),
})

const todayIso = () => new Date().toISOString().split('T')[0]

/**
 * Create (record = null) or edit (record given) a dining record.
 * Service date and meal session cannot be changed on edit (PATCH /dining/:id does not accept them).
 * onSave(data) may be async; return false to keep the modal open.
 */
export default function RecordMealModal({ open, onClose, defaultMealType = 'Breakfast', onSave, record = null, loading = false }) {
  const isEdit = Boolean(record)

  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(mealSchema),
    defaultValues: {
      mealDate: todayIso(),
      mealType: defaultMealType,
      customersServed: '',
      roomGuestsCount: '',
      walkInCount: '',
      mealRemarks: '',
    },
  })

  useEffect(() => {
    if (!open) return
    reset(
      record
        ? {
            mealDate: record.date || todayIso(),
            mealType: record.mealType || defaultMealType,
            customersServed: record.customersServed ?? '',
            roomGuestsCount: record.roomGuestsCount ?? '',
            walkInCount: record.walkInCount ?? '',
            mealRemarks: record.remarks || '',
          }
        : {
            mealDate: todayIso(),
            mealType: defaultMealType,
            customersServed: '',
            roomGuestsCount: '',
            walkInCount: '',
            mealRemarks: '',
          },
    )
  }, [open, defaultMealType, record, reset])

  const watchedMealType = watch('mealType')

  const handleFormSubmit = async (data) => {
    const ok = await onSave(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Meal Count' : 'Record Customer Meal Count'}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="meal-form" size="md" loading={loading}>
            {isEdit ? 'Save Changes' : 'Save Meal Record'}
          </CommonButton>
        </>
      }
    >
      <form id="meal-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="mealDate"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Service Date"
                type="date"
                required
                disabled={isEdit}
                {...field}
                error={errors.mealDate?.message}
              />
            )}
          />

          <Controller
            name="mealType"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Meal Session"
                required
                disabled={isEdit}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.mealType?.message}
                options={MEAL_TYPE_OPTIONS}
              />
            )}
          />
        </div>

        <Controller
          name="customersServed"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`Number of Customers Served (${watchedMealType})`}
              type="number"
              min="0"
              required
              {...field}
              error={errors.customersServed?.message}
              placeholder="e.g. 50"
            />
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="roomGuestsCount"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="In-house Guests"
                type="number"
                min="0"
                {...field}
                error={errors.roomGuestsCount?.message}
                placeholder="e.g. 35"
              />
            )}
          />
          <Controller
            name="walkInCount"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Walk-ins"
                type="number"
                min="0"
                {...field}
                error={errors.walkInCount?.message}
                placeholder="e.g. 10"
              />
            )}
          />
        </div>

        <Controller
          name="mealRemarks"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Remarks / Audit Note"
              multiline
              rows={2}
              {...field}
              error={errors.mealRemarks?.message}
              placeholder={`e.g. ${watchedMealType} buffet service completed smoothly...`}
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
