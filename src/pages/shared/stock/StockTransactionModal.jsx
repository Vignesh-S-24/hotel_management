import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const txSchema = yup.object({
  quantity: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum quantity is 1'),
  notes: yup.string().trim(),
})

export default function StockTransactionModal({ item, txType, onClose, onConfirm }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(txSchema),
    defaultValues: { quantity: '', notes: '' },
  })

  useEffect(() => {
    if (item) {
      reset({ quantity: '', notes: '' })
    }
  }, [item, reset])

  const handleFormSubmit = (data) => {
    onConfirm(item, data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(item)}
      onClose={onClose}
      title={txType === 'purchase' ? 'Receive / Purchase Stock' : 'Log Stock Usage'}
      description={`${item?.name} (${item?.category})`}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="quantity"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`Quantity (${item?.unit})`}
              type="number"
              min="1"
              required
              {...field}
              error={errors.quantity?.message}
              placeholder="e.g. 10"
            />
          )}
        />

        <Controller
          name="notes"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Usage / Purchase Note"
              {...field}
              error={errors.notes?.message}
              placeholder="e.g. Replaced faulty switches on Floor 3"
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant={txType === 'purchase' ? 'success' : 'danger'}>
            Confirm
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
