import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const assignTaskSchema = yup.object({
  assignedTo: yup.string().required('Please select an employee'),
  note: yup.string().trim(),
})

/** Calls onConfirmAssign({ assignedTo, note }) — the POST /tasks/{id}/assign body. */
export default function AssignTaskModal({ open, task, users = [], onClose, onConfirmAssign, loading = false }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(assignTaskSchema),
    defaultValues: { assignedTo: '', note: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ assignedTo: task?.assignedToId || '', note: '' })
    }
  }, [open, task, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onConfirmAssign({ assignedTo: data.assignedTo, note: data.note || undefined })
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && task)}
      onClose={onClose}
      title={`${task?.assignedToId ? 'Reassign' : 'Assign'} Task: ${task?.title}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="assign-task-form" size="md" loading={loading}>
            {task?.assignedToId ? 'Reassign' : 'Assign'}
          </CommonButton>
        </>
      }
    >
      <form id="assign-task-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="assignedTo"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Assign Employee"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.assignedTo?.message}
              placeholder="Select Employee..."
              options={users.map((u) => ({
                value: u.id,
                label: `${u.name} (${String(u.role || '').toUpperCase()}${u.employeeId ? ` - ${u.employeeId}` : ''})`,
              }))}
            />
          )}
        />

        <Controller
          name="note"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Reason / Note"
              multiline
              rows={3}
              {...field}
              error={errors.note?.message}
              placeholder="e.g. Original assignee on leave today"
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
