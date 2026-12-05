import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const createTaskSchema = yup.object({
  title: yup.string().trim().required('Task title is required').min(3, 'Enter at least 3 characters'),
  category: yup.string().required('Category is required'),
  assignedToId: yup.string().required('Please assign an employee'),
  priority: yup.string().required('Priority is required'),
  dueTime: yup.string().required('Due time is required'),
  instructions: yup.string().trim(),
})

const DEFAULT_VALUES = {
  title: '',
  category: 'Room Cleaning',
  assignedToId: '',
  priority: 'medium',
  dueTime: '14:00',
  instructions: '',
}

export default function CreateTaskModal({ open, onClose, users = [], onCreateTask }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(createTaskSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onCreateTask(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Create New Hotel Operation Task"
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="create-task-form" size="md">
            Assign Task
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
                options={[
                  { value: 'Room Cleaning', label: 'Room Cleaning' },
                  { value: 'Floor Cleaning', label: 'Floor Cleaning' },
                  { value: 'Bathroom Cleaning', label: 'Bathroom Cleaning' },
                  { value: 'Laundry', label: 'Laundry' },
                  { value: 'Floor Inspection', label: 'Floor Inspection' },
                  { value: 'Daily Supplies', label: 'Daily Supplies' },
                  { value: 'Stock Management', label: 'Stock Management' },
                  { value: 'Maintenance Supplies', label: 'Maintenance Supplies' },
                  { value: 'General Hotel Operations', label: 'General Hotel Operations' },
                ]}
              />
            )}
          />

          <Controller
            name="assignedToId"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Assign Employee"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.assignedToId?.message}
                placeholder="Select Employee..."
                options={(users || [])
                  .filter((u) => u.role === 'hk' || u.role === 'fo')
                  .map((u) => ({
                    value: u.staffId || u.id,
                    label: `${u.name} (${u.role.toUpperCase()} - ${u.employeeId})`,
                  }))}
              />
            )}
          />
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
                options={[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' },
                  { value: 'urgent', label: 'Urgent' },
                ]}
              />
            )}
          />

          <Controller
            name="dueTime"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Due Time"
                type="time"
                {...field}
                error={errors.dueTime?.message}
              />
            )}
          />
        </div>

        <Controller
          name="instructions"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Instructions"
              multiline
              rows={3}
              {...field}
              error={errors.instructions?.message}
              placeholder="Specific instructions, chemical dilution, checklist requirements..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
