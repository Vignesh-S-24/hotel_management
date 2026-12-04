import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import {
  Footprints,
  Sun,
  Moon,
  Plus,
  Calendar,
  Clock,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { FLOOR_WALK_SHIFTS, ROLES } from '../../utils/constants'
import { useToast } from '../../components/common/CommonToast'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonModal from '../../components/common/CommonModal'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'

export default function FloorWalkPage() {
  const { user } = useAuth()
  const { floors, floorInspections, addFloorInspection } = useData()
  const toast = useToast()

  const [activeShiftFilter, setActiveShiftFilter] = useState('all')
  const [showLogModal, setShowLogModal] = useState(false)

  const floorWalkSchema = yup.object({
    shift: yup.string().required('Shift is required'),
    floorNumber: yup.number().required('Floor is required'),
    areaName: yup.string().trim().required('Specific inspection area is required'),
    inspectionTime: yup.string().trim().required('Inspection time is required'),
    remarks: yup.string().trim().required('Inspection remarks are required').min(5, 'Enter at least 5 characters'),
  })

  const {
    control,
    handleSubmit: handleFormSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(floorWalkSchema),
    defaultValues: {
      shift: FLOOR_WALK_SHIFTS.MORNING,
      floorNumber: 1,
      areaName: 'Ground Floor & Reception Lobby',
      inspectionTime: '09:00 AM',
      remarks: '',
    },
  })


  const canLog = user.role === ROLES.SUPERVISOR || user.role === ROLES.OWNER

  const filteredInspections = floorInspections.filter((fi) => {
    if (activeShiftFilter === 'all') return true
    return fi.shift === activeShiftFilter
  })


  const onSubmitFloorWalk = (data) => {
    addFloorInspection({
      shift: data.shift,
      floorNumber: Number(data.floorNumber),
      areaName: data.areaName,
      date: new Date().toISOString().split('T')[0],
      time: data.inspectionTime,
      remarks: data.remarks,
      photos: [],
      status: 'completed',
    })

    toast.success('Floor Walk Submitted', `${data.shift.toUpperCase()} inspection recorded.`)
    setShowLogModal(false)
    reset()
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text tracking-tight flex items-center gap-2.5">
            <Footprints className="w-7 h-7 text-primary" />
            Daily Floor Walk Inspections
          </h1>
          <p className="text-sm text-text-muted">
            Mandatory two floor walks per day (Morning & Evening) with photo proof and remarks.
          </p>
        </div>

        {canLog && (
          <CommonButton
            variant="primary"
            icon={Plus}
            onClick={() => setShowLogModal(true)}
          >
            Record Floor Walk
          </CommonButton>
        )}
      </div>

      {/* Two Shift Cards Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md">
              <Sun className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                Morning Inspection
              </div>
              <div className="text-sm font-semibold text-text mt-0.5">
                Between 08:30 AM – 11:30 AM
              </div>
              <div className="text-xs text-text-muted">Corridors, Lobbies, Service Carts</div>
            </div>
          </div>
          <CommonBadge tone="success">Active Shift</CommonBadge>
        </div>

        <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Moon className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-400">
                Evening Inspection
              </div>
              <div className="text-sm font-semibold text-text mt-0.5">
                Between 05:30 PM – 08:30 PM
              </div>
              <div className="text-xs text-text-muted">Lighting, Noise levels, Dustbins</div>
            </div>
          </div>
          <CommonBadge tone="neutral">Pending / Later</CommonBadge>
        </div>
      </div>

      {/* Filter and Shift Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => setActiveShiftFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
            activeShiftFilter === 'all'
              ? 'bg-primary text-white'
              : 'bg-surface border border-border text-text-muted hover:text-text'
          }`}
        >
          All Floor Walks ({floorInspections.length})
        </button>
        <button
          onClick={() => setActiveShiftFilter('morning')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
            activeShiftFilter === 'morning'
              ? 'bg-amber-600 text-white'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          Morning Shifts
        </button>
        <button
          onClick={() => setActiveShiftFilter('evening')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
            activeShiftFilter === 'evening'
              ? 'bg-indigo-600 text-white'
              : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
          }`}
        >
          Evening Shifts
        </button>
      </div>

      {/* Inspection History Timeline Cards */}
      <div className="space-y-4">
        {filteredInspections.map((fi) => (
          <div
            key={fi.id}
            className="bg-surface rounded-2xl border border-border p-5 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3 mb-3">
              <div className="flex items-center gap-3">
                <CommonBadge
                  tone={fi.shift === 'morning' ? 'warning' : 'violet'}
                  className="uppercase font-bold"
                >
                  {fi.shift === 'morning' ? <Sun className="w-3.5 h-3.5 mr-1 inline" /> : <Moon className="w-3.5 h-3.5 mr-1 inline" />}
                  {fi.shift} Floor Walk
                </CommonBadge>
                <span className="font-bold text-sm text-text">
                  Floor {fi.floorNumber} — {fi.areaName}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-text-muted">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {fi.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {fi.time}
                </span>
                <CommonBadge tone="success" dot>
                  Submitted
                </CommonBadge>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs font-semibold text-text-muted block mb-1">
                  Supervisor Remarks & Observations:
                </span>
                <p className="text-xs text-text bg-surface-subtle p-3 rounded-xl border border-border/70">
                  {fi.remarks}
                </p>
              </div>

              {fi.photos && fi.photos.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-text-muted block mb-1.5">
                    Floor Inspection Photos ({fi.photos.length}):
                  </span>
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {fi.photos.map((img, idx) => (
                      <div key={idx} className="relative group shrink-0">
                        <img
                          src={img}
                          alt="Floor Walk inspection"
                          className="w-28 h-24 object-cover rounded-xl border border-border cursor-pointer hover:opacity-90 shadow-sm"
                          onClick={() => window.open(img, '_blank')}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-[11px] text-text-muted pt-2 border-t border-border flex items-center justify-between">
                <span>Inspected by: <strong className="text-text">{fi.inspectedBy}</strong></span>
                <span>ID: {fi.id}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Record Floor Walk Modal with CommonModal */}
      <CommonModal
        open={showLogModal}
        onClose={() => setShowLogModal(false)}
        title="Record Daily Floor Walk"
        description="Submit morning or evening floor inspection record with mandatory proof photos."
      >
        <form onSubmit={handleFormSubmit(onSubmitFloorWalk)} noValidate className="space-y-4">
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
            <CommonButton
              variant="secondary"
              onClick={() => setShowLogModal(false)}
            >
              Cancel
            </CommonButton>
            <CommonButton
              type="submit"
              variant="primary"
            >
              Submit Inspection Report
            </CommonButton>
          </div>
        </form>
      </CommonModal>
    </div>
  )
}
