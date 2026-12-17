import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const schema = yup.object({
  targetFloor: yup.string().required('Select a floor or property'),
  propertyName: yup.string().trim().required('Property name is required'),
})

const DEFAULT_FLOORS = ['1', '2', '3', '4']

export default function RenamePropertyModal({
  open,
  onClose,
  onSubmit,
  floors = [],
  initialFloor = null,
  propertyNames = {},
}) {
  const floorList = (floors.length ? floors : DEFAULT_FLOORS)
    .filter((f) => f !== undefined && f !== null && f !== '' && f !== 'undefined' && f !== 'null')
    .map(String)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const getFloorLabel = (floor) => propertyNames[String(floor)] || `Floor ${floor}`
  const firstFloor = initialFloor ?? floorList[0] ?? ''

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { targetFloor: '', propertyName: '' },
  })

  // Reset only when the modal opens, so typing isn't wiped by parent re-renders.
  useEffect(() => {
    if (open) {
      reset({ targetFloor: firstFloor, propertyName: firstFloor ? getFloorLabel(firstFloor) : '' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleFormSubmit = async (data) => {
    try {
      await onSubmit?.(data)
      onClose()
    } catch {
      /* keep modal open when API call fails */
    }
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Rename property"
      description="Update the display name for a floor or property."
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="targetFloor"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Select property / floor"
              required
              value={field.value}
              onChange={(e) => {
                const val = e.target.value
                field.onChange(val)
                setValue('propertyName', getFloorLabel(val))
              }}
              error={errors.targetFloor?.message}
              options={floorList.map((f) => ({ value: f, label: getFloorLabel(f) }))}
            />
          )}
        />

        <CommonInput
          label="New property name"
          required
          placeholder="e.g. Property A"
          error={errors.propertyName?.message}
          {...register('propertyName')}
        />

        <div className="flex justify-end gap-2 pt-2">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="primary">
            Save name
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
