import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const CATEGORY_OPTIONS = [
  'Room Cleaning',
  'Floor Cleaning',
  'Bathroom Cleaning',
  'Laundry',
  'Floor Inspection',
  'Daily Supplies',
  'Stock Management',
  'Maintenance Supplies',
  'General Hotel Operations',
].map((c) => ({ value: c, label: c }))

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

// Value for <input type="datetime-local"> in local time.
const toLocalInput = (value) => {
  const d = value ? new Date(value) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const defaultDue = () => {
  const d = new Date()
  d.setHours(14, 0, 0, 0)
  return toLocalInput(d)
}

const buildSchema = (isEdit) =>
  yup.object({
    title: yup.string().trim().required('Task title is required').min(3, 'Enter at least 3 characters'),
    category: yup.string().required('Category is required'),
    assignedTo: isEdit ? yup.string() : yup.string().required('Please assign an employee'),
    priority: yup.string().required('Priority is required'),
    dueDate: yup.string().required('Due date & time is required'),
    roomId: yup.string(),
    description: yup.string().trim(),
  })

const emptyValues = () => ({
  title: '',
  category: 'Room Cleaning',
  assignedTo: '',
  priority: 'medium',
  dueDate: defaultDue(),
  roomId: '',
  description: '',
})

/**
 * Create a task, or edit one when `task` is given.
 * Calls onSubmit(values) where dueDate is an ISO string and empty roomId/assignedTo are omitted.
 */
export default function CreateTaskModal({ open, onClose, task = null, users = [], rooms = [], onSubmit, loading = false }) {
  const isEdit = Boolean(task)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(buildSchema(isEdit)),
    defaultValues: emptyValues(),
  })

  useEffect(() => {
    if (!open) return
    reset(
      task
        ? {
            title: task.title || '',
            category: task.category || 'Room Cleaning',
            assignedTo: task.assignedToId || '',
            priority: task.priority || 'medium',
            dueDate: task.dueDate ? toLocalInput(task.dueDate) : defaultDue(),
            roomId: task.roomId || '',
            description: task.description || '',
          }
        : emptyValues(),
    )
  }, [open, task, reset])

  const handleFormSubmit = async (data) => {
    const payload = {
      title: data.title,
      description: data.description || undefined,
      category: data.category,
      priority: data.priority,
      roomId: data.roomId || undefined,
      dueDate: new Date(data.dueDate).toISOString(),
      ...(isEdit ? {} : { assignedTo: data.assignedTo }),
    }
    const ok = await onSubmit(payload)
    if (ok !== false) onClose()
  }

  const categoryOptions =
    task?.category && !CATEGORY_OPTIONS.some((o) => o.value === task.category)
      ? [...CATEGORY_OPTIONS, { value: task.category, label: task.category }]
      : CATEGORY_OPTIONS

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Task: ${task?.title}` : 'Create New Hotel Operation Task'}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="create-task-form" size="md" loading={loading}>
            {isEdit ? 'Save Changes' : 'Assign Task'}
          </CommonButton>
        </>
      }
    >
      <form id="create-task-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Task Title"
              required
              {...field}
              error={errors.title?.message}
              placeholder="e.g. Deep Clean 3rd Floor Linen Cupboard"
            />
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Category"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.category?.message}
                options={categoryOptions}
              />
            )}
          />

          {isEdit ? (
            <Controller
              name="roomId"
              control={control}
              render={({ field }) => (
                <CommonSelect
                  label="Room (optional)"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  placeholder="No room"
                  options={rooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))}
                />
              )}
            />
          ) : (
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
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Priority"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.priority?.message}
                options={PRIORITY_OPTIONS}
              />
            )}
          />

          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Due Date & Time"
                type="datetime-local"
                required
                {...field}
                error={errors.dueDate?.message}
              />
            )}
          />
        </div>

        {!isEdit && (
          <Controller
            name="roomId"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Room (optional)"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="No room"
                options={rooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))}
              />
            )}
          />
        )}

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Instructions"
              multiline
              rows={3}
              {...field}
              error={errors.description?.message}
              placeholder="Specific instructions, chemical dilution, checklist requirements..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
