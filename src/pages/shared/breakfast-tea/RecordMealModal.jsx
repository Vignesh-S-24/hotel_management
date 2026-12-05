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

const mealSchema = yup.object({
  mealDate: yup.string().required('Service date is required'),
  mealType: yup.string().required('Meal session is required'),
  customersServed: yup.number().typeError('Must be a number').required('Customer count is required').min(0, 'Cannot be negative'),
  mealRemarks: yup.string().trim(),
})

export default function RecordMealModal({ open, onClose, defaultMealType = 'Breakfast', onSave }) {
  const todayIso = new Date().toISOString().split('T')[0]

  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(mealSchema),
    defaultValues: { mealDate: todayIso, mealType: defaultMealType, customersServed: '', mealRemarks: '' },
  })

  useEffect(() => {
    if (open) {
      reset({
        mealDate: new Date().toISOString().split('T')[0],
        mealType: defaultMealType,
        customersServed: '',
        mealRemarks: '',
      })
    }
  }, [open, defaultMealType, reset])

  const watchedMealType = watch('mealType')

  const handleFormSubmit = (data) => {
    onSave(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Record Customer Meal Count"
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="meal-form" size="md">
            Save Meal Record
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
