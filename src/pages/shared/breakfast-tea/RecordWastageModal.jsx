import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { FOOD_WASTAGE_REASONS } from '../../../utils/constants'

const wastageSchema = yup.object({
  wastageDate: yup.string().required('Date is required'),
  wastageItem: yup.string().required('Item is required'),
  wastageQty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  wastageReason: yup.string().required('Reason is required'),
  wastageRemarks: yup.string().trim(),
})

export default function RecordWastageModal({ open, onClose, onSave }) {
  const todayIso = new Date().toISOString().split('T')[0]

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(wastageSchema),
    defaultValues: { wastageDate: todayIso, wastageItem: 'Breakfast', wastageQty: 1, wastageReason: 'Excess Prepared', wastageRemarks: '' },
  })

  useEffect(() => {
    if (open) {
      reset({
        wastageDate: new Date().toISOString().split('T')[0],
        wastageItem: 'Breakfast',
        wastageQty: 1,
        wastageReason: 'Excess Prepared',
        wastageRemarks: '',
      })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSave(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Record Food / Beverage Wastage"
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="fb-wastage-form" variant="danger" size="md">
            Confirm Wastage Entry
          </CommonButton>
        </>
      }
    >
      <form id="fb-wastage-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-400">
          <p className="font-bold">Business Rule (Section 20.4):</p>
          <p>Wastage is tracked independently and does not reduce the number of customers served.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="wastageDate"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Date"
                type="date"
                required
                {...field}
                error={errors.wastageDate?.message}
              />
            )}
          />

          <Controller
            name="wastageItem"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Meal / Beverage Item"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.wastageItem?.message}
                options={[
                  { value: 'Breakfast', label: 'Breakfast (Portions)' },
                  { value: 'Lunch', label: 'Lunch (Portions)' },
                  { value: 'Dinner', label: 'Dinner (Portions)' },
                  { value: 'Tea', label: 'Tea (Cups)' },
                  { value: 'Coffee', label: 'Coffee (Cups)' },
                ]}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="wastageQty"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Quantity"
                type="number"
                min="1"
                required
                {...field}
                error={errors.wastageQty?.message}
              />
            )}
          />

          <Controller
            name="wastageReason"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Reason"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.wastageReason?.message}
                options={FOOD_WASTAGE_REASONS.map((r) => ({ value: r, label: r }))}
              />
            )}
          />
        </div>

        <Controller
          name="wastageRemarks"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Incident Description / Remarks"
              multiline
              rows={2}
              {...field}
              error={errors.wastageRemarks?.message}
              placeholder="e.g. 3 dinner portions unconsumed after buffet hours..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
