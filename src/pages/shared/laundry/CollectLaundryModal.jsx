import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const collectSchema = yup.object({
  itemId: yup.string().required('Laundry item is required'),
  qty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
})

export default function CollectLaundryModal({ open, onClose, laundryItems = [], onCollect }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(collectSchema),
    defaultValues: { itemId: laundryItems[0]?.id || '', qty: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ itemId: laundryItems[0]?.id || '', qty: '' })
    }
  }, [open, laundryItems, reset])

  const handleFormSubmit = (data) => {
    onCollect(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Collect Dirty Laundry"
      description="Record dirty items gathered from hotel rooms."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="itemId"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Laundry Item"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.itemId?.message}
              options={laundryItems.map((i) => ({
                value: i.id,
                label: `${i.name} (${i.category})`,
              }))}
            />
          )}
        />

        <Controller
          name="qty"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Collected Quantity (pcs)"
              type="number"
              min="1"
              required
              {...field}
              error={errors.qty?.message}
              placeholder="e.g. 25"
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Confirm Dirty Collection
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
