import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const qtySchema = yup.object({
  quantity: yup
    .number()
    .typeError('Quantity must be a number')
    .required('Quantity is required')
    .min(1, 'Minimum quantity is 1'),
})

export default function SupplyQuantityModal({
  supply,
  mode,
  onClose,
  onConfirm,
}) {
  const isUse = mode === 'use'
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(qtySchema),
    defaultValues: { quantity: '' },
  })

  useEffect(() => {
    if (supply) {
      reset({ quantity: '' })
    }
  }, [supply, reset])

  const handleFormSubmit = (data) => {
    onConfirm(supply, data.quantity)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(supply)}
      onClose={onClose}
      title={isUse ? 'Record Supply Consumption' : 'Receive Supplies'}
      description={supply?.name}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="quantity"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`${isUse ? 'Quantity Consumed' : 'Received Quantity'} (${supply?.unit})`}
              type="number"
              min="1"
              max={isUse ? supply?.availableStock : undefined}
              required
              {...field}
              error={errors.quantity?.message}
              placeholder={isUse ? 'e.g. 15' : 'e.g. 50'}
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant={isUse ? 'danger' : 'primary'}>
            {isUse ? 'Record Consumption' : 'Confirm Received Stock'}
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
