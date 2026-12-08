import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const completeTaskSchema = yup.object({
  note: yup.string().trim(),
  submitForVerification: yup.boolean(),
})

const DEFAULT_VALUES = { note: '', submitForVerification: true }

/** Calls onConfirmComplete({ submitForVerification, note }) — the POST /tasks/{id}/complete body. */
export default function CompleteTaskModal({ open, task, onClose, onConfirmComplete, loading = false }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(completeTaskSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onConfirmComplete({
      submitForVerification: Boolean(data.submitForVerification),
      note: data.note || undefined,
    })
    if (ok !== false) onClose()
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
          <CommonButton type="submit" form="complete-task-form" variant="primary" size="md" loading={loading}>
            Submit Completion Proof
          </CommonButton>
        </>
      }
    >
      <form id="complete-task-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-xs text-text-primary">
          <p className="font-bold">Staff Proof Submission:</p>
          <p>
            Submit your task completion note. With verification on, the task moves to{' '}
            <strong>VERIFICATION_PENDING</strong> for supervisor inspection.
          </p>
        </div>

        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Completion Remarks / Work Done"
              multiline
              rows={3}
              {...field}
              error={errors.note?.message}
              placeholder="e.g. Floor thoroughly mopped and sanitized, waste bin emptied..."
            />
          )}
        />

        <Controller
          name="submitForVerification"
          control={control}
          render={({ field }) => (
            <label className="flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border accent-primary"
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
              />
              Submit for supervisor verification now
            </label>
          )}
        />
      </form>
    </CommonModal>
  )
}
