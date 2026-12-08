import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const progressSchema = yup.object({
  progressPercent: yup
    .number()
    .typeError('Enter a number')
    .required('Progress is required')
    .min(0, 'Minimum is 0')
    .max(100, 'Maximum is 100'),
  note: yup.string().trim(),
})

/** Calls onConfirmProgress({ progressPercent, note }) — the PATCH /tasks/{id}/progress body. */
export default function TaskProgressModal({ open, task, onClose, onConfirmProgress, loading = false }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(progressSchema),
    defaultValues: { progressPercent: 0, note: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ progressPercent: Number(task?.progressPercent) || 0, note: '' })
    }
  }, [open, task, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onConfirmProgress({ progressPercent: Number(data.progressPercent), note: data.note || undefined })
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && task)}
      onClose={onClose}
      title={`Update Progress: ${task?.title}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="task-progress-form" size="md" loading={loading}>
            Save Progress
          </CommonButton>
        </>
      }
    >
      <form id="task-progress-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="progressPercent"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              <CommonInput
                label="Progress (%)"
                type="number"
                min={0}
                max={100}
                required
                {...field}
                error={errors.progressPercent?.message}
              />
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Number(field.value) || 0}
                onChange={(e) => field.onChange(Number(e.target.value))}
                className="w-full accent-primary"
                aria-label="Progress slider"
              />
            </div>
          )}
        />

        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Note"
              multiline
              rows={2}
              {...field}
              error={errors.note?.message}
              placeholder="e.g. Bathroom done, starting bedroom"
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
