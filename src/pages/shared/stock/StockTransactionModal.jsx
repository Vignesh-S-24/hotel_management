import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { ADJUSTMENT_TYPE_OPTIONS } from './stockUtils'

const receiptSchema = yup.object({
  quantity: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum quantity is 1'),
  reason: yup.string().trim(),
})

// Business rule: every adjustment needs a reason.
const adjustSchema = yup.object({
  adjustmentType: yup.string().oneOf(['adjustment_in', 'adjustment_out']).required('Type is required'),
  quantity: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum quantity is 1'),
  reason: yup.string().trim().required('Reason is required for adjustments').min(3, 'Enter at least 3 characters'),
})

/**
 * txType 'receipt' → POST /stock/:id/receipt { quantity, reason }
 * txType 'adjust'  → POST /stock/:id/adjust  { adjustmentType, quantity, reason }
 */
export default function StockTransactionModal({ item, txType, onClose, onConfirm, submitting = false }) {
  const isAdjust = txType === 'adjust'
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(isAdjust ? adjustSchema : receiptSchema),
    defaultValues: { adjustmentType: 'adjustment_out', quantity: '', reason: '' },
  })

  useEffect(() => {
    if (item) {
      reset({ adjustmentType: 'adjustment_out', quantity: '', reason: '' })
    }
  }, [item, txType, reset])

  const handleFormSubmit = async (data) => {
    const payload = isAdjust
      ? { adjustmentType: data.adjustmentType, quantity: Number(data.quantity), reason: data.reason }
      : { quantity: Number(data.quantity), ...(data.reason ? { reason: data.reason } : {}) }
    const ok = await onConfirm(item, payload)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={Boolean(item)}
      onClose={onClose}
      title={isAdjust ? 'Adjust Stock Balance' : 'Receive / Purchase Stock'}
      description={`${item?.name} (${item?.category}) · Available: ${item?.availableQuantity ?? 0} ${item?.unit ?? ''}`}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        {isAdjust && (
          <Controller
            name="adjustmentType"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Adjustment Type"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.adjustmentType?.message}
                options={ADJUSTMENT_TYPE_OPTIONS}
              />
            )}
          />
        )}

        <Controller
          name="quantity"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`Quantity (${item?.unit ?? ''})`}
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
          name="reason"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={isAdjust ? 'Adjustment Reason' : 'Receipt Note (supplier / invoice no.)'}
              required={isAdjust}
              {...field}
              error={errors.reason?.message}
              placeholder={isAdjust ? 'e.g. Damaged in store / stock count correction' : 'e.g. Supplier ABC, Invoice #1234'}
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant={isAdjust ? 'primary' : 'success'} loading={submitting}>
            Confirm
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
