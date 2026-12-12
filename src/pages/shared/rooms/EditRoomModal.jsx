import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { ROOM_STATUS, ROOM_STATUS_LABELS } from '../../../utils/constants'

const schema = yup.object({
  number: yup.string().trim().required('Room number is required'),
  floor: yup.string().required('Floor is required'),
  type: yup.string().required('Room type is required'),
  status: yup.string().required('Status is required'),
})

export default function EditRoomModal({
  room,
  onClose,
  onSubmitRoom,
  roomTypes = [],
  getFloorLabel,
  loading = false,
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      number: '',
      floor: '1',
      type: roomTypes[0] || '',
      status: ROOM_STATUS.AVAILABLE,
    },
  })

  useEffect(() => {
    if (room) {
      reset({
        number: room.number || '',
        floor: String(room.floor ?? '1'),
        type: room.type || roomTypes[0] || '',
        status: room.status || ROOM_STATUS.AVAILABLE,
      })
    }
  }, [room, roomTypes, reset])

  const handleFormSubmit = async (data) => {
    const ok = await onSubmitRoom(room, data)
    if (ok !== false) onClose()
  }

  return (
    <CommonModal
      open={Boolean(room)}
      onClose={onClose}
      title={room ? `Edit room ${room.number}` : 'Edit room'}
      description="Update room details on the property board."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <CommonInput
          label="Room number"
          required
          placeholder="e.g. 109 or A101"
          error={errors.number?.message}
          {...register('number')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Controller
            name="floor"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Property / Floor"
                required
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.floor?.message}
                options={[
                  { value: '1', label: getFloorLabel(1) },
                  { value: '2', label: getFloorLabel(2) },
                  { value: '3', label: getFloorLabel(3) },
                  { value: '4', label: getFloorLabel(4) },
                ]}
              />
            )}
          />

          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <CommonSelect
                label="Room type"
                required
                placeholder="Select room type"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={errors.type?.message}
                options={(roomTypes.length ? roomTypes : ['standard', 'deluxe', 'suite']).map((type) => ({
                  value: type,
                  label: type,
                }))}
              />
            )}
          />
        </div>

        <Controller
          name="status"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Status"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.status?.message}
              options={Object.entries(ROOM_STATUS).map(([, value]) => ({
                value,
                label: ROOM_STATUS_LABELS[value] || value,
              }))}
            />
          )}
        />

        <div className="flex justify-end gap-2 pt-2">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary" loading={loading}>
            Save changes
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
