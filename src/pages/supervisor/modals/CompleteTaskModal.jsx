import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const completeTaskSchema = yup.object({
  completionRemarks: yup.string().trim(),
})

export default function CompleteTaskModal({ open, task, onClose, onConfirmComplete }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(completeTaskSchema),
    defaultValues: { completionRemarks: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ completionRemarks: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onConfirmComplete(data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && task)}
      onClose={onClose}
      title={`Complete Task: ${task?.title}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="complete-task-form" variant="primary" size="md">
            Submit Completion Proof
          </CommonButton>
        </>
      }
    >
      <form id="complete-task-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-xs text-text-primary">
          <p className="font-bold">Staff Proof Submission:</p>
          <p>Submit your task completion note. Task status will transition to <strong>VERIFICATION_PENDING</strong> for supervisor inspection.</p>
        </div>

        <Controller
          name="completionRemarks"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Completion Remarks / Work Done"
              multiline
              rows={3}
              {...field}
              error={errors.completionRemarks?.message}
              placeholder="e.g. Floor thoroughly mopped and sanitized, waste bin emptied..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
