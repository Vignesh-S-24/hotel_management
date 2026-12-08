import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { itemTypeLabel } from './laundryUtils'

// PATCH /laundry/{id} — { assignedTo, vendorName, notes }
export default function EditLaundryBatchModal({ open, onClose, batch, staff = [], onSave }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { assignedTo: '', vendorName: '', notes: '' } })

  useEffect(() => {
    if (open && batch) {
      reset({ assignedTo: batch.assignedToId || '', vendorName: batch.vendorName || '', notes: batch.notes || '' })
    }
  }, [open, batch, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onSave(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Edit Laundry Batch"
      description={batch ? `${itemTypeLabel(batch.itemType)} · ${batch.totalQuantity} pcs` : undefined}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="assignedTo"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Assigned To"
              placeholder="Unassigned"
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              options={staff.map((s) => ({ value: s.id, label: s.name }))}
            />
          )}
        />

        <Controller
          name="vendorName"
          control={control}
          render={({ field }) => <CommonInput label="Laundry Vendor" {...field} />}
        />

        <Controller
          name="notes"
          control={control}
          render={({ field }) => <CommonInput label="Notes" {...field} />}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={isSubmitting}>
            Save Changes
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
