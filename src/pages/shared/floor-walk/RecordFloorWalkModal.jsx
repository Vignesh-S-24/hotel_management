import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { FLOOR_WALK_CHECKLIST, INSPECTION_TYPES, OVERALL_STATUSES, floorLabel } from './floorWalkUtils'

// POST /floor-walk — { inspectionType, floor, location, roomId, checklist, observations, issuesFound, attachments, overallStatus }
const floorWalkSchema = yup.object({
  inspectionType: yup.string().required('Inspection type is required'),
  floor: yup.number().typeError('Floor is required').required('Floor is required'),
  location: yup.string().trim().required('Specific inspection area is required'),
  roomId: yup.string(),
  observations: yup.string().trim().required('Observations are required').min(5, 'Enter at least 5 characters'),
  issuesFound: yup.string().trim(),
  overallStatus: yup.string().required(),
})

const buildDefaults = (floors) => ({
  inspectionType: INSPECTION_TYPES[0].value,
  floor: floors[0] ?? 1,
  location: '',
  roomId: '',
  checklist: FLOOR_WALK_CHECKLIST.map((item) => ({ item, passed: true, notes: '' })),
  observations: '',
  issuesFound: '',
  overallStatus: 'passed',
})

export default function RecordFloorWalkModal({ open, onClose, floors = [], rooms = [], onSubmitFloorWalk }) {
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(floorWalkSchema),
    defaultValues: buildDefaults(floors),
  })

  const selectedFloor = useWatch({ control, name: 'floor' })
  const checklist = useWatch({ control, name: 'checklist' }) || []
  const floorRooms = rooms.filter((r) => String(r.floor) === String(selectedFloor))

  useEffect(() => {
    if (open) reset(buildDefaults(floors))
  }, [open, floors, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onSubmitFloorWalk({ ...data, checklist })
    if (ok !== false) onClose()
  }

  const toggleItem = (idx) => {
    const next = checklist.map((c, i) => (i === idx ? { ...c, passed: !c.passed } : c))
    setValue('checklist', next)
    if (next.some((c) => !c.passed)) setValue('overallStatus', 'attention_needed')
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Record Daily Floor Walk"
      description="Submit a floor inspection with checklist results and observations."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="inspectionType"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Inspection Type"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.inspectionType?.message}
                options={INSPECTION_TYPES}
              />
            )}
          />

          <Controller
            name="floor"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Select Floor"
                required
                value={field.value}
                onChange={(e) => {
                  field.onChange(Number(e.target.value))
                  setValue('roomId', '')
                }}
                error={errors.floor?.message}
                options={floors.map((f) => ({ value: f, label: floorLabel(f) }))}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="location"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Specific Inspection Area"
                required
                {...field}
                error={errors.location?.message}
                placeholder="e.g. 2nd Floor Lobby"
              />
            )}
          />

          <Controller
            name="roomId"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Room (optional)"
                placeholder="Common area"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                options={floorRooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))}
              />
            )}
          />
        </div>

        <div>
          <span className="text-sm font-medium text-text-primary block mb-1.5">Checklist</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {checklist.map((c, idx) => (
              <label
                key={c.item}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer font-medium ${
                  c.passed ? 'border-border bg-surface-muted/50 text-text' : 'border-error/40 bg-error-soft text-error'
                }`}
              >
                <input type="checkbox" checked={c.passed} onChange={() => toggleItem(idx)} className="text-primary focus:ring-primary" />
                <span>{c.item}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">
            Observations <span className="text-error">*</span>
          </label>
          <Controller
            name="observations"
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
          {errors.observations && <p className="mt-1 text-xs text-error font-medium">{errors.observations.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">Issues Found (one per line)</label>
          <Controller
            name="issuesFound"
            control={control}
            render={({ field }) => (
              <textarea rows={2} {...field} placeholder={'e.g. Lobby bulb fused\nFire exit sign loose'} className="field-control" />
            )}
          />
        </div>

        <div>
          <span className="text-sm font-medium text-text-primary block mb-1.5">Overall Status</span>
          <Controller
            name="overallStatus"
            control={control}
            render={({ field }) => (
              <div className="grid grid-cols-3 gap-2 text-xs text-text">
                {OVERALL_STATUSES.map((s) => (
                  <label
                    key={s.value}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-muted/50 px-3 py-2 cursor-pointer font-medium"
                  >
                    <input
                      type="radio"
                      value={s.value}
                      checked={field.value === s.value}
                      onChange={() => field.onChange(s.value)}
                      className="text-primary focus:ring-primary"
                    />
                    <span>{s.label}</span>
                  </label>
                ))}
              </div>
            )}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={isSubmitting}>
            Submit Inspection Report
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
