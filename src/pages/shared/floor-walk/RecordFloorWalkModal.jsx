import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { FLOOR_WALK_SHIFTS } from '../../../utils/constants'

const floorWalkSchema = yup.object({
  shift: yup.string().required('Shift is required'),
  floorNumber: yup.number().required('Floor is required'),
  areaName: yup.string().trim().required('Specific inspection area is required'),
  inspectionTime: yup.string().trim().required('Inspection time is required'),
  remarks: yup.string().trim().required('Inspection remarks are required').min(5, 'Enter at least 5 characters'),
})

const DEFAULT_VALUES = {
  shift: FLOOR_WALK_SHIFTS.MORNING,
  floorNumber: 1,
  areaName: 'Ground Floor & Reception Lobby',
  inspectionTime: '09:00 AM',
  remarks: '',
}

export default function RecordFloorWalkModal({ open, onClose, floors = [], onSubmitFloorWalk }) {
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(floorWalkSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES)
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSubmitFloorWalk(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Record Daily Floor Walk"
      description="Submit morning or evening floor inspection record with mandatory proof photos."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="shift"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Shift"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.shift?.message}
                options={[
                  { value: FLOOR_WALK_SHIFTS.MORNING, label: 'Morning Inspection' },
                  { value: FLOOR_WALK_SHIFTS.EVENING, label: 'Evening Inspection' },
                ]}
              />
            )}
          />

          <Controller
            name="floorNumber"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Select Floor"
                required
                value={field.value}
                onChange={(e) => {
                  const num = Number(e.target.value)
                  field.onChange(num)
                  const found = floors.find((f) => f.floorNumber === num)
                  if (found) setValue('areaName', found.name, { shouldValidate: true })
                }}
                error={errors.floorNumber?.message}
                options={floors.map((f) => ({
                  value: f.floorNumber,
                  label: `Floor ${f.floorNumber} (${f.name})`,
                }))}
              />
            )}
          />
        </div>

        <Controller
          name="areaName"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Specific Inspection Area"
              required
              {...field}
              error={errors.areaName?.message}
              placeholder="e.g. Lift lobby, East Wing hallway, emergency exit"
            />
          )}
        />

        <Controller
          name="inspectionTime"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Inspection Time"
              required
              {...field}
              error={errors.inspectionTime?.message}
            />
          )}
        />

        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">
            Inspection Remarks & Cleanliness Notes <span className="text-error">*</span>
          </label>
          <Controller
            name="remarks"
            control={control}
            render={({ field }) => (
              <textarea
                rows={3}
                {...field}
                placeholder="State corridor condition, floor polish, lighting, trash clearance, HK carts..."
                className="field-control"
              />
            )}
          />
          {errors.remarks && (
            <p className="mt-1 text-xs text-error font-medium">{errors.remarks.message}</p>
          )}
        </div>

        <div>
          <label className="text-sm font-medium text-text-primary block mb-1.5">
            Floor Condition Rating
          </label>
          <div className="grid grid-cols-3 gap-2 text-xs text-text">
            {['Excellent', 'Good', 'Needs Attention'].map((rating) => (
              <label key={rating} className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-muted/50 px-3 py-2 cursor-pointer font-medium">
                <input type="radio" name="floorRating" value={rating} defaultChecked={rating === 'Good'} className="text-primary focus:ring-primary" />
                <span>{rating}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Submit Inspection Report
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
