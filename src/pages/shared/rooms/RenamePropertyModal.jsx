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

export default function RenamePropertyModal({
  open,
  onClose,
  onSubmitRename,
  getFloorLabel,
}) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { targetFloor: '1', propertyName: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ targetFloor: '1', propertyName: getFloorLabel(1) })
    }
  }, [open, getFloorLabel, reset])

  const handleFormSubmit = (data) => {
    onSubmitRename(data)
    onClose()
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
              options={[
                { value: '1', label: getFloorLabel(1) },
                { value: '2', label: getFloorLabel(2) },
                { value: '3', label: getFloorLabel(3) },
                { value: '4', label: getFloorLabel(4) },
              ]}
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
