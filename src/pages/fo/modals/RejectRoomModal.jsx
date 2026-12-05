import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const rejectSchema = yup.object({
  rejectionReason: yup.string().trim().required('Mandatory rejection reason is required').min(5, 'Enter at least 5 characters'),
})

export default function RejectRoomModal({ open, room, onClose, onConfirmReject }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(rejectSchema),
    defaultValues: { rejectionReason: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ rejectionReason: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onConfirmReject(data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && room)}
      onClose={onClose}
      title={`Reject Cleaning: Room ${room?.number}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="reject-room-form" variant="danger" size="md">
            Confirm Rejection & Dispatch Re-cleaning
          </CommonButton>
        </>
      }
    >
      <form id="reject-room-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-400">
          <p className="font-bold">Rejection Rule (Section 19):</p>
          <p>Rejection reason is mandatory. Room status will automatically transition to <strong>RE_CLEANING_REQUIRED</strong> and a rework task will be created for the assigned housekeeper.</p>
        </div>

        <Controller
          name="rejectionReason"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Mandatory Rejection Reason & Inspection Defect Notes"
              required
              multiline
              rows={3}
              {...field}
              error={errors.rejectionReason?.message}
              placeholder="e.g. Water marks on bathroom mirror, towel set missing from rack, under-bed dust found..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
