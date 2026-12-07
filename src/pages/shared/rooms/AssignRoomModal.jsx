import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const schema = yup.object({
  assignedHk: yup.string().required('Housekeeper is required'),
  reassignmentReason: yup.string().trim(),
})

export default function AssignRoomModal({
  room,
  hkStaffList = [],
  onClose,
  onSubmitAssign,
}) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      assignedHk: room?.assignedHkId || '',
      reassignmentReason: '',
    },
  })

  useEffect(() => {
    if (room) {
      reset({
        assignedHk: room.assignedHkId || '',
        reassignmentReason: '',
      })
    }
  }, [room, reset])

  const handleFormSubmit = async (data) => {
    await onSubmitAssign(room, data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(room)}
      onClose={onClose}
      title={room ? `Assign Room ${room.number} Housekeeping` : 'Assign Housekeeping'}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="assignedHk"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Housekeeper"
              required
              placeholder="Select housekeeper"
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.assignedHk?.message}
              options={hkStaffList.map((hk) => ({
                value: hk._id || hk.id || hk.staffId,
                label: hk.name,
              }))}
            />
          )}
        />

        <Controller
          name="reassignmentReason"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Notes (optional)"
              placeholder="Instructions or notes for housekeeper"
              value={field.value}
              onChange={field.onChange}
              error={errors.reassignmentReason?.message}
            />
          )}
        />

        <div className="flex justify-end gap-2 pt-2">
          <CommonButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" loading={isSubmitting}>
            Assign Housekeeper
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
