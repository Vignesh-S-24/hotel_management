import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const requestSchema = yup.object({
  qty: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  reason: yup.string().trim().required('Operational reason is required').min(5, 'Enter at least 5 characters'),
})

export default function RequestStockModal({ open, item, onClose, onSubmitRequest }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(requestSchema),
    defaultValues: { qty: 1, reason: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ qty: 1, reason: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSubmitRequest(data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && item)}
      onClose={onClose}
      title={`Request Stock: ${item?.itemName}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="request-stock-form" size="md">
            Submit Replenishment Request
          </CommonButton>
        </>
      }
    >
      <form id="request-stock-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-surface-muted border border-border text-xs">
          <p className="font-semibold text-text-primary">Verified Current Balance: 0 {item?.unit}</p>
          <p className="text-text-secondary mt-0.5">Zero-balance condition met. Submit request for Supervisor approval.</p>
        </div>

        <Controller
          name="qty"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`Requested Quantity (${item?.unit})`}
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
