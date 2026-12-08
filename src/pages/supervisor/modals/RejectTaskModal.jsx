import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const rejectTaskSchema = yup.object({
  decision: yup.string().oneOf(['rework', 'reject']).required(),
  note: yup.string().trim().required('Mandatory rejection reason is required').min(5, 'Enter at least 5 characters'),
})

const DEFAULT_VALUES = { decision: 'rework', note: '' }

/** Calls onConfirmReject({ decision: 'rework' | 'reject', note }) — the POST /tasks/{id}/verify body. */
export default function RejectTaskModal({ open, task, onClose, onConfirmReject, loading = false }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(rejectTaskSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onConfirmReject({ decision: data.decision, note: data.note })
    if (ok !== false) onClose()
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
          <CommonButton type="submit" form="reject-task-form" variant="danger" size="md" loading={loading}>
            Confirm Rejection
          </CommonButton>
        </>
      }
    >
      <form id="reject-task-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-400">
          <p className="font-bold">Supervisor Rework Policy (Section 4 & 19):</p>
          <p>
            Rejection reason is mandatory. <strong>Request rework</strong> sends the task back to the assignee;{' '}
            <strong>Reject</strong> closes it as rejected.
          </p>
        </div>

        <Controller
          name="decision"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Decision"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.decision?.message}
              options={[
                { value: 'rework', label: 'Request rework (REWORK_REQUIRED)' },
                { value: 'reject', label: 'Reject task (REJECTED)' },
              ]}
            />
          )}
        />

        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Mandatory Rejection / Rework Instructions"
              required
              multiline
              rows={3}
              {...field}
              error={errors.note?.message}
              placeholder="e.g. Corners not dusted properly, floor still damp..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
