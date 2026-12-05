import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const dispatchSchema = yup.object({
  itemId: yup.string().required('Laundry item is required'),
  qty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  vendorName: yup.string().trim().required('Vendor name is required'),
})

export default function DispatchLaundryModal({ open, onClose, laundryItems = [], defaultItemId = '', onDispatch }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(dispatchSchema),
    defaultValues: { itemId: defaultItemId || laundryItems[0]?.id || '', qty: '', vendorName: 'Royal Cleaners & Laundry Ltd.' },
  })

  useEffect(() => {
    if (open) {
      reset({ itemId: defaultItemId || laundryItems[0]?.id || '', qty: '', vendorName: 'Royal Cleaners & Laundry Ltd.' })
    }
  }, [open, defaultItemId, laundryItems, reset])

  const handleFormSubmit = (data) => {
    onDispatch(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Dispatch Laundry for Washing"
      description="Hand over dirty laundry to external laundry vendor."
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
                label: `${i.name} (Dirty Available: ${i.dirtyQty} pcs)`,
              }))}
            />
          )}
        />

        <Controller
          name="qty"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Dispatch Quantity (pcs)"
              type="number"
              min="1"
              required
              {...field}
              error={errors.qty?.message}
              placeholder="e.g. 40"
            />
          )}
        />

        <Controller
          name="vendorName"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Laundry Vendor Name"
              required
              {...field}
              error={errors.vendorName?.message}
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Send for Laundry
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
