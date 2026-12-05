import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { CLEANING_TYPES } from '../../../utils/constants'

export default function AssignRoomModal({
  room,
  onClose,
  onAssign,
  hkStaffList = [],
}) {
  const schema = yup.object({
    cleaningType: yup.string().required('Cleaning activity type is required'),
    assignedHk: yup.string().required('Please select housekeeping staff'),
    reassignmentReason: yup.string().trim().when('assignedHk', {
      is: (val) => Boolean(room?.assignedHkId && room.assignedHkId !== val),
      then: (s) => s.required('Reassignment reason is required'),
      otherwise: (s) => s.notRequired(),
    }),
  })

  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      cleaningType: room?.cleaningType || CLEANING_TYPES.FULL_CLEANING,
      assignedHk: '',
      reassignmentReason: '',
    },
  })

  useEffect(() => {
    if (room) {
      reset({
        cleaningType: room.cleaningType || CLEANING_TYPES.FULL_CLEANING,
        assignedHk: '',
        reassignmentReason: '',
      })
    }
  }, [room, reset])

  const watchedAssignedHk = watch('assignedHk')

  const handleFormSubmit = (data) => {
    onAssign(room, data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(room)}
      onClose={onClose}
      title={`Assign Cleaning: Room ${room?.number}`}
      description={`${room?.type} • Floor ${room?.floor}`}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="cleaningType"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Cleaning Activity Type"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.cleaningType?.message}
              options={[
                { value: CLEANING_TYPES.FULL_CLEANING, label: 'Full Cleaning (Complete bedding, towels, amenities & bathroom)' },
                { value: CLEANING_TYPES.FLOOR_CLEANING, label: 'Floor Cleaning (Sweep, mop, dusting)' },
                { value: CLEANING_TYPES.FULL_CHANGE, label: 'Full Change (Bedding & Linen change only)' },
              ]}
            />
          )}
        />

        <Controller
          name="assignedHk"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Select Housekeeping Staff"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.assignedHk?.message}
              placeholder="Choose Staff..."
              options={hkStaffList.map((hk) => ({
                value: hk.staffId,
                label: `${hk.name} (${hk.employeeId}) ${hk.availability === 'on_leave' ? '— [ON LEAVE]' : hk.availability === 'unavailable' ? '— [UNAVAILABLE]' : ''}`,
              }))}
            />
          )}
        />

        {Boolean(room?.assignedHkId && room.assignedHkId !== watchedAssignedHk) && (
          <div className="space-y-1.5 p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs">
            <label className="font-bold text-amber-800 dark:text-amber-400 block">
              Mandatory Reassignment Reason (APK Policy)
            </label>
            <Controller
              name="reassignmentReason"
              control={control}
              render={({ field }) => (
                <textarea
                  rows={2}
                  {...field}
                  placeholder="e.g. Current staff called in sick, priority VIP arrival on 2nd floor, shift turnover..."
                  className="w-full text-xs rounded border border-border bg-background p-2 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              )}
            />
            {errors.reassignmentReason && (
              <p className="text-xs text-error font-medium">{errors.reassignmentReason.message}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Confirm Assignment
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
