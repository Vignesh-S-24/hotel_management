import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { MAINTENANCE_CATEGORIES } from '../../../utils/constants'

const maintSchema = yup.object({
  category: yup.string().required('Category is required'),
  priority: yup.string().required('Priority is required'),
  title: yup.string().trim().required('Issue summary is required').min(3, 'Enter at least 3 characters'),
  description: yup.string().trim(),
  roomBlocked: yup.boolean(),
})

const DEFAULT_VALUES = {
  category: 'Plumbing',
  priority: 'medium',
  title: '',
  description: '',
  roomBlocked: false,
}

export default function ReportMaintenanceModal({ open, room, onClose, onSubmitMaint, loading = false }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(maintSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onSubmitMaint(data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && room)}
      onClose={onClose}
      title={`Report Maintenance Issue: Room ${room?.number}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="hk-maint-form" variant="danger" size="md" loading={loading}>
            Report Issue
          </CommonButton>
        </>
      }
    >
      <form id="hk-maint-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Defect Category"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.category?.message}
                options={MAINTENANCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            )}
          />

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
        </div>

        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Issue Summary"
              required
              {...field}
              error={errors.title?.message}
              placeholder="e.g. Shower mixer broken / AC not cooling"
            />
          )}
        />

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Description & Notes"
              multiline
              rows={2}
              {...field}
              error={errors.description?.message}
              placeholder="Explain where the defect is located in the room..."
            />
          )}
        />

        <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400">Block Room from Booking?</span>
            <p className="text-[11px] text-text-secondary">Mark room NOT AVAILABLE until technician fixes it.</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <Controller
              name="roomBlocked"
              control={control}
              render={({ field }) => (
                <input
                  type="checkbox"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="sr-only peer"
                />
              )}
            />
            <div className="w-9 h-5 bg-surface-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-600"></div>
          </label>
        </div>
      </form>
    </CommonModal>
  )
}
