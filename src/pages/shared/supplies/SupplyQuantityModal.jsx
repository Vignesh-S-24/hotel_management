import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonSelect from '../../../components/common/CommonSelect'
import CommonModal from '../../../components/common/CommonModal'

const qtySchema = yup.object({
  quantity: yup
    .number()
    .typeError('Quantity must be a number')
    .required('Quantity is required')
    .min(1, 'Minimum quantity is 1'),
  roomId: yup.string(),
  notes: yup.string(),
})

/**
 * mode = 'use'  → log consumption (POST /supplies/usage)
 * mode = 'add'  → receive stock (PATCH /supplies/:id currentStock)
 * onConfirm(supply, { quantity, roomId, notes }) may be async; return false to keep the modal open.
 */
export default function SupplyQuantityModal({
  supply,
  mode,
  onClose,
  onConfirm,
  roomOptions = [],
  loading = false,
}) {
  const isUse = mode === 'use'
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(qtySchema),
    defaultValues: { quantity: '', roomId: '', notes: '' },
  })

  useEffect(() => {
    if (supply) {
      reset({ quantity: '', roomId: '', notes: '' })
    }
  }, [supply, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onConfirm(supply, data)
    if (ok !== false) onClose()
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
              label={`${isUse ? 'Quantity Consumed' : 'Received Quantity'} (${supply?.unit || ''})`}
              type="number"
              min="1"
              max={isUse ? supply?.currentStock : undefined}
              required
              {...field}
              error={errors.quantity?.message}
              placeholder={isUse ? 'e.g. 15' : 'e.g. 50'}
            />
          )}
        />

        {isUse && roomOptions.length > 0 && (
          <Controller
            name="roomId"
            control={control}
            render={({ field }) => (
              <CommonSelect label="Room (optional)" placeholder="Not room specific" options={roomOptions} {...field} />
            )}
          />
        )}

        {isUse && (
          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <CommonInput label="Notes" multiline rows={2} {...field} placeholder="Optional remarks" />
            )}
          />
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant={isUse ? 'danger' : 'primary'} loading={loading}>
            {isUse ? 'Record Consumption' : 'Confirm Received Stock'}
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
