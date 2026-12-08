import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { itemTypeLabel } from './laundryUtils'

// POST /laundry/{id}/return — { returnedQuantity, damagedQuantity, note }
const returnSchema = yup.object({
  batchId: yup.string().required('Laundry batch is required'),
  returnedQuantity: yup.number().typeError('Must be a number').required('Returned quantity is required').min(1, 'Minimum is 1'),
  damagedQuantity: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
  note: yup.string().trim(),
})

export default function ReturnLaundryModal({ open, onClose, batches = [], defaultBatchId = '', onReturn }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(returnSchema),
    defaultValues: { batchId: '', returnedQuantity: '', damagedQuantity: 0, note: '' },
  })

  useEffect(() => {
    if (open) {
      const batch = batches.find((b) => b.id === defaultBatchId) || batches[0]
      const pending = batch ? Math.max((batch.sentQuantity || batch.totalQuantity) - batch.returnedQuantity, 0) : ''
      reset({ batchId: batch?.id || '', returnedQuantity: pending || '', damagedQuantity: 0, note: '' })
    }
  }, [open, defaultBatchId, batches, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onReturn(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Receive Laundry Return"
      description="Record a full or partial return from the laundry vendor."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="batchId"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Laundry Batch"
              required
              placeholder={batches.length ? undefined : 'No batches with the vendor'}
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.batchId?.message}
              options={batches.map((b) => ({
                value: b.id,
                label: `${itemTypeLabel(b.itemType)}${b.vendorName ? ` · ${b.vendorName}` : ''} (With vendor: ${Math.max(
                  (b.sentQuantity || b.totalQuantity) - b.returnedQuantity,
                  0,
                )} pcs)`,
              }))}
            />
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="returnedQuantity"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Returned Quantity (pcs)"
                type="number"
                min="1"
                required
                {...field}
                error={errors.returnedQuantity?.message}
                placeholder="e.g. 38"
              />
            )}
          />

          <Controller
            name="damagedQuantity"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Damaged Items (pcs)"
                type="number"
                min="0"
                {...field}
                error={errors.damagedQuantity?.message}
              />
            )}
          />
        </div>

        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Reconciliation Notes"
              {...field}
              error={errors.note?.message}
              placeholder="e.g. 2 torn pillow covers billed to vendor"
            />
          )}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="success" loading={isSubmitting} disabled={!batches.length}>
            Record Return
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
