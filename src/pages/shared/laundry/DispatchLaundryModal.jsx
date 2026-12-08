import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { itemTypeLabel } from './laundryUtils'

// POST /laundry/{id}/send — { sentQuantity, vendorName, note }
const dispatchSchema = yup.object({
  batchId: yup.string().required('Laundry batch is required'),
  sentQuantity: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  vendorName: yup.string().trim().required('Vendor name is required'),
  note: yup.string().trim(),
})

export default function DispatchLaundryModal({ open, onClose, batches = [], defaultBatchId = '', onDispatch }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(dispatchSchema),
    defaultValues: { batchId: '', sentQuantity: '', vendorName: '', note: '' },
  })

  useEffect(() => {
    if (open) {
      const batch = batches.find((b) => b.id === defaultBatchId) || batches[0]
      reset({
        batchId: batch?.id || '',
        sentQuantity: batch?.totalQuantity || '',
        vendorName: batch?.vendorName || 'Royal Cleaners & Laundry Ltd.',
        note: '',
      })
    }
  }, [open, defaultBatchId, batches, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onDispatch(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Dispatch Laundry for Washing"
      description="Hand over a dirty laundry batch to the external laundry vendor."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="batchId"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Laundry Batch"
              required
              placeholder={batches.length ? undefined : 'No batches ready to send'}
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.batchId?.message}
              options={batches.map((b) => ({
                value: b.id,
                label: `${itemTypeLabel(b.itemType)}${b.roomNumber ? ` · Room ${b.roomNumber}` : ''} (${b.totalQuantity} pcs)`,
              }))}
            />
          )}
        />

        <Controller
          name="sentQuantity"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Dispatch Quantity (pcs)"
              type="number"
              min="1"
              required
              {...field}
              error={errors.sentQuantity?.message}
              placeholder="e.g. 40"
            />
          )}
        />

        <Controller
          name="vendorName"
          control={control}
          render={({ field }) => (
            <CommonInput label="Laundry Vendor Name" required {...field} error={errors.vendorName?.message} />
          )}
        />

        <Controller
          name="note"
          control={control}
          render={({ field }) => <CommonInput label="Note" {...field} placeholder="e.g. Express service requested" />}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={isSubmitting} disabled={!batches.length}>
            Send for Laundry
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
