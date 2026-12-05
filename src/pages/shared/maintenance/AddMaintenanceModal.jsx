import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { MAINTENANCE_AREAS, MAINTENANCE_CATEGORIES } from '../../../utils/constants'

export default function AddMaintenanceModal({ open, onClose, rooms = [], onCreate }) {
  const [targetType, setTargetType] = useState('room')

  const createSchema = yup.object({
    roomNumber: yup.string().when([], {
      is: () => targetType === 'room',
      then: (s) => s.required('Room number is required'),
      otherwise: (s) => s.notRequired(),
    }),
    commonArea: yup.string().when([], {
      is: () => targetType === 'common',
      then: (s) => s.required('Common area is required'),
      otherwise: (s) => s.notRequired(),
    }),
    floor: yup.string().required('Floor is required'),
    category: yup.string().required('Category is required'),
    priority: yup.string().required('Priority is required'),
    title: yup.string().trim().required('Issue summary title is required').min(3, 'Enter at least 3 characters'),
    description: yup.string().trim(),
    roomBlocked: yup.boolean(),
  })

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(createSchema),
    defaultValues: {
      roomNumber: '',
      commonArea: 'Reception',
      floor: '1',
      category: 'Plumbing',
      priority: 'medium',
      title: '',
      description: '',
      roomBlocked: false,
    },
  })

  useEffect(() => {
    if (open) {
      setTargetType('room')
      reset({
        roomNumber: '',
        commonArea: 'Reception',
        floor: '1',
        category: 'Plumbing',
        priority: 'medium',
        title: '',
        description: '',
        roomBlocked: false,
      })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onCreate(data, targetType)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Add New Maintenance Request"
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="add-maintenance-form" size="md">
            Submit Request
          </CommonButton>
        </>
      }
    >
      <form id="add-maintenance-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="flex items-center gap-4 text-xs font-semibold">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="targetType"
              checked={targetType === 'room'}
              onChange={() => setTargetType('room')}
            />
            Guest Room
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="targetType"
              checked={targetType === 'common'}
              onChange={() => setTargetType('common')}
            />
            Common Hotel Area
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {targetType === 'room' ? (
            <Controller
              name="roomNumber"
              control={control}
              render={({ field }) => (
                <CommonSelect
                  label="Room Number"
                  required
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  error={errors.roomNumber?.message}
                  placeholder="Select Room..."
                  options={rooms.map((r) => ({
                    value: r.number,
                    label: `Room ${r.number} (Floor ${r.floor})`,
                  }))}
                />
              )}
            />
          ) : (
            <Controller
              name="commonArea"
              control={control}
              render={({ field }) => (
                <CommonSelect
                  label="Common Area"
                  required
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  error={errors.commonArea?.message}
                  options={MAINTENANCE_AREAS.map((a) => ({ value: a, label: a }))}
                />
              )}
            />
          )}

          <Controller
            name="floor"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Floor"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.floor?.message}
                options={[
                  { value: '1', label: '1st Floor' },
                  { value: '2', label: '2nd Floor' },
                  { value: '3', label: '3rd Floor' },
                  { value: '4', label: '4th Floor / Terrace' },
                ]}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Maintenance Category"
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
              label="Issue Summary Title"
              required
              {...field}
              error={errors.title?.message}
              placeholder="e.g. AC unit leaking water over desk"
            />
          )}
        />

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Issue Description & Details"
              multiline
              rows={2}
              {...field}
              error={errors.description?.message}
              placeholder="Describe exact symptoms, sound, or inspection findings..."
            />
          )}
        />

        {targetType === 'room' && (
          <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-rose-700 dark:text-rose-400">Block Room from Booking?</span>
              <p className="text-[11px] text-text-secondary">If enabled, room is marked NOT_AVAILABLE until repair is verified.</p>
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
        )}
      </form>
    </CommonModal>
  )
}
