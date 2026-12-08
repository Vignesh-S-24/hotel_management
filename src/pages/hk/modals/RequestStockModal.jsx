import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const requestSchema = yup.object({
  stockItemId: yup.string().required('Select an item'),
  qty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  reason: yup.string().trim().required('Operational reason is required').min(5, 'Enter at least 5 characters'),
})

/**
 * Builds POST /stock/requests { items: [{ stockItemId, requestedQuantity }], notes }.
 * With `item` the stock item is fixed; without it the user picks from `itemOptions`.
 */
export default function RequestStockModal({
  open,
  item,
  itemOptions = [],
  optionsLoading = false,
  onClose,
  onSubmitRequest,
  submitting = false,
}) {
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(requestSchema),
    defaultValues: { stockItemId: '', qty: 1, reason: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ stockItemId: item?.itemId ?? '', qty: 1, reason: '' })
    }
  }, [open, item, reset])

  const selectedId = watch('stockItemId')
  const unit = item?.unit ?? itemOptions.find((o) => o.value === selectedId)?.unit ?? ''

  const handleFormSubmit = async (data) => {
    const ok = await onSubmitRequest({
      items: [{ stockItemId: data.stockItemId, requestedQuantity: Number(data.qty) }],
      notes: data.reason,
    })
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={Boolean(open)}
      onClose={onClose}
      title={item ? `Request Stock: ${item.itemName}` : 'New Stock Request'}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="request-stock-form" size="md" loading={submitting}>
            Submit Replenishment Request
          </CommonButton>
        </>
      }
    >
      <form id="request-stock-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-surface-muted border border-border text-xs">
          <p className="font-semibold text-text-primary">
            Verified Current Balance: 0 {unit}
          </p>
          <p className="text-text-secondary mt-0.5">Zero-balance condition met. Submit request for Supervisor approval.</p>
        </div>

        {!item && (
          <Controller
            name="stockItemId"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Stock Item"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.stockItemId?.message}
                placeholder={optionsLoading ? 'Loading items…' : 'Select an item'}
                options={itemOptions}
              />
            )}
          />
        )}

        <Controller
          name="qty"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`Requested Quantity${unit ? ` (${unit})` : ''}`}
              type="number"
              min="1"
              required
              {...field}
              error={errors.qty?.message}
            />
          )}
        />

        <Controller
          name="reason"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Request Reason / Operational Need"
              required
              multiline
              rows={3}
              {...field}
              error={errors.reason?.message}
              placeholder="e.g. Preparing 8 checkout suites on 2nd floor..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
