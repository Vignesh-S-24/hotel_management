import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const handoverSchema = yup.object({
  shiftType: yup.string().required('Shift direction is required'),
  incomingStaff: yup.string().trim().required('Receiving staff name is required'),
  pendingCheckouts: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
  openComplaints: yup.number().typeError('Must be a number').min(0, 'Cannot be negative'),
  handoverNotes: yup.string().trim(),
})

const DEFAULT_VALUES = {
  shiftType: 'Morning to Evening',
  incomingStaff: '',
  pendingCheckouts: 0,
  openComplaints: 0,
  handoverNotes: '',
}

export default function ShiftHandoverModal({ open, onClose, onSaveHandover }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(handoverSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSaveHandover(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Log Front Desk Shift Handover"
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="shift-handover-form" variant="primary" size="md">
            Save Handover Log
          </CommonButton>
        </>
      }
    >
      <form id="shift-handover-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="shiftType"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Shift Direction"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.shiftType?.message}
                options={[
                  { value: 'Morning to Evening', label: 'Morning → Evening' },
                  { value: 'Evening to Night', label: 'Evening → Night' },
                  { value: 'Night to Morning', label: 'Night → Morning' },
                ]}
              />
            )}
          />

          <Controller
            name="incomingStaff"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Receiving Staff (Incoming FO)"
                {...field}
                error={errors.incomingStaff?.message}
                required
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="pendingCheckouts"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Pending Checkouts"
                type="number"
                {...field}
                error={errors.pendingCheckouts?.message}
              />
            )}
          />
          <Controller
            name="openComplaints"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Open Guest Complaints"
                type="number"
                {...field}
                error={errors.openComplaints?.message}
              />
            )}
          />
        </div>

        <Controller
          name="handoverNotes"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Key Turnover Notes & Follow-ups"
              multiline
              rows={3}
              {...field}
              error={errors.handoverNotes?.message}
              placeholder="e.g. Room 204 requested late checkout at 14:00, VIP airport pickup arriving at 17:30..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
