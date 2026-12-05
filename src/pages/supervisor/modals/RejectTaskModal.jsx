import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const rejectTaskSchema = yup.object({
  rejectionReason: yup.string().trim().required('Mandatory rejection reason is required').min(5, 'Enter at least 5 characters'),
})

export default function RejectTaskModal({ open, task, onClose, onConfirmReject }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(rejectTaskSchema),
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
      open={Boolean(open && task)}
      onClose={onClose}
      title={`Reject Task Proof: ${task?.title}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="reject-task-form" variant="danger" size="md">
            Confirm Rejection (REWORK_REQUIRED)
          </CommonButton>
        </>
      }
    >
      <form id="reject-task-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-400">
          <p className="font-bold">Supervisor Rework Policy (Section 4 & 19):</p>
          <p>Rejection reason is mandatory. Task will transition to <strong>REWORK_REQUIRED</strong> and the assignee will be notified immediately.</p>
        </div>

        <Controller
          name="rejectionReason"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Mandatory Rejection / Rework Instructions"
              required
              multiline
              rows={3}
              {...field}
              error={errors.rejectionReason?.message}
              placeholder="e.g. Corners not dusted properly, floor still damp..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
