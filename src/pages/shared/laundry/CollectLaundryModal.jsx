import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { LAUNDRY_ITEM_TYPES } from './laundryUtils'

// POST /laundry — { itemType, totalQuantity, roomId, assignedTo, vendorName, notes }
const collectSchema = yup.object({
  itemType: yup.string().required('Item type is required'),
  totalQuantity: yup.number().typeError('Must be a number').required('Quantity is required').min(1, 'Minimum is 1'),
  roomId: yup.string(),
  assignedTo: yup.string(),
  vendorName: yup.string().trim(),
  notes: yup.string().trim(),
})

const DEFAULT_VALUES = {
  itemType: LAUNDRY_ITEM_TYPES[0].value,
  totalQuantity: '',
  roomId: '',
  assignedTo: '',
  vendorName: '',
  notes: '',
}

export default function CollectLaundryModal({ open, onClose, rooms = [], staff = [], onCollect }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(collectSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) reset(DEFAULT_VALUES)
  }, [open, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onCollect(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Collect Dirty Laundry"
      description="Create a laundry batch for dirty items gathered from hotel rooms."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="itemType"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Item Type"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.itemType?.message}
                options={LAUNDRY_ITEM_TYPES}
              />
            )}
          />

          <Controller
            name="totalQuantity"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Collected Quantity (pcs)"
                type="number"
                min="1"
                required
                {...field}
                error={errors.totalQuantity?.message}
                placeholder="e.g. 25"
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="roomId"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Room"
                placeholder="No specific room"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                options={rooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))}
              />
            )}
          />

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
        </div>

        <Controller
          name="vendorName"
          control={control}
          render={({ field }) => (
            <CommonInput label="Laundry Vendor (optional)" {...field} placeholder="e.g. Royal Cleaners & Laundry Ltd." />
          )}
        />

        <Controller
          name="notes"
          control={control}
          render={({ field }) => <CommonInput label="Notes" {...field} placeholder="e.g. Heavy stains on 2 sheets" />}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={isSubmitting}>
            Confirm Dirty Collection
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
