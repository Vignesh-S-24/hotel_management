import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const returnSchema = yup.object({
  itemId: yup.string().required('Laundry item is required'),
  returnedQty: yup.number().typeError('Must be a number').required('Returned quantity is required').min(1, 'Minimum is 1'),
  damagedQty: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
  missingQty: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
  notes: yup.string().trim(),
})

export default function ReturnLaundryModal({ open, onClose, laundryItems = [], defaultItemId = '', onReturn }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(returnSchema),
    defaultValues: { itemId: defaultItemId || laundryItems[0]?.id || '', returnedQty: '', damagedQty: 0, missingQty: 0, notes: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ itemId: defaultItemId || laundryItems[0]?.id || '', returnedQty: '', damagedQty: 0, missingQty: 0, notes: '' })
    }
  }, [open, defaultItemId, laundryItems, reset])

  const handleFormSubmit = (data) => {
    onReturn(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Receive Laundry Return"
      description="Returned fresh items are added automatically to fresh inventory stock."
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
                label: `${i.name} (With vendor: ${i.sentQty} pcs)`,
              }))}
            />
          )}
        />

        <Controller
          name="returnedQty"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Accepted Fresh Quantity (pcs)"
              type="number"
              min="0"
              required
              {...field}
              error={errors.returnedQty?.message}
              placeholder="e.g. 38"
            />
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="damagedQty"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Damaged Items (pcs)"
                type="number"
                min="0"
                {...field}
                error={errors.damagedQty?.message}
              />
            )}
          />

          <Controller
            name="missingQty"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Missing Items (pcs)"
                type="number"
                min="0"
                {...field}
                error={errors.missingQty?.message}
              />
            )}
          />
        </div>

        <Controller
          name="notes"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Reconciliation Notes"
              {...field}
              error={errors.notes?.message}
              placeholder="e.g. 2 torn pillow covers billed to vendor"
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="success">
            Accept & Update Fresh Stock
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
