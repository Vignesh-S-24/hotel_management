import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const tcSchema = yup.object({
  tcDate: yup.string().required('Service date is required'),
  serviceTime: yup.string().trim(),
  teaCount: yup.number().typeError('Must be a number').required('Tea count is required').min(0, 'Cannot be negative'),
  coffeeCount: yup.number().typeError('Must be a number').required('Coffee count is required').min(0, 'Cannot be negative'),
  tcRemarks: yup.string().trim(),
})

export default function RecordTeaCoffeeModal({ open, onClose, onSave }) {
  const todayIso = new Date().toISOString().split('T')[0]

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(tcSchema),
    defaultValues: { tcDate: todayIso, serviceTime: '07:00 - 10:30 AM', teaCount: '', coffeeCount: '', tcRemarks: '' },
  })

  useEffect(() => {
    if (open) {
      reset({
        tcDate: new Date().toISOString().split('T')[0],
        serviceTime: '07:00 - 10:30 AM',
        teaCount: '',
        coffeeCount: '',
        tcRemarks: '',
      })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSave(data)
    onClose()
  }

  return (
    <CommonModal
      open={open}
      onClose={onClose}
      title="Record Customer Tea & Coffee Count"
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="tea-coffee-form" size="md">
            Save Beverage Record
          </CommonButton>
        </>
      }
    >
      <form id="tea-coffee-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="tcDate"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Service Date"
                type="date"
                required
                {...field}
                error={errors.tcDate?.message}
              />
            )}
          />

          <Controller
            name="serviceTime"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Service Window"
                {...field}
                error={errors.serviceTime?.message}
                placeholder="e.g. 07:00 - 10:30 AM"
              />
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Controller
            name="teaCount"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Tea Cups Count"
                type="number"
                min="0"
                required
                {...field}
                error={errors.teaCount?.message}
                placeholder="0"
              />
            )}
          />

          <Controller
            name="coffeeCount"
            control={control}
            render={({ field }) => (
              <CommonInput
                label="Coffee Cups Count"
                type="number"
                min="0"
                required
                {...field}
                error={errors.coffeeCount?.message}
                placeholder="0"
              />
            )}
          />
        </div>

        <Controller
          name="tcRemarks"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Remarks"
              multiline
              rows={2}
              {...field}
              error={errors.tcRemarks?.message}
              placeholder="Delivery notes or special customer requests..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
