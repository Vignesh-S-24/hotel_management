import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'

const wastageSchema = yup.object({
  qty: yup.number().typeError('Must be a number').required('Quantity is required').min(0.1, 'Must be greater than 0'),
  reason: yup.string().required('Reason is required'),
  notes: yup.string().trim(),
})

export default function ReportWastageModal({ open, item, onClose, onSubmitWastage }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(wastageSchema),
    defaultValues: { qty: 1, reason: 'Spillage', notes: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ qty: 1, reason: 'Spillage', notes: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onSubmitWastage(data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && item)}
      onClose={onClose}
      title={`Report Wastage: ${item?.itemName}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="wastage-form" variant="danger" size="md">
            Record Material Wastage
          </CommonButton>
        </>
      }
    >
      <form id="wastage-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="qty"
          control={control}
          render={({ field }) => (
            <CommonInput
              label={`Wasted Quantity (${item?.unit})`}
              type="number"
              step="0.1"
              required
              {...field}
              error={errors.qty?.message}
            />
          )}
        />

        <Controller
          name="reason"
          control={control}
          render={({ field }) => (
            <CommonSelect
              label="Wastage Reason (Section 17)"
              required
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.reason?.message}
              options={[
                { value: 'Spillage', label: 'Spillage' },
                { value: 'Damaged Bottle', label: 'Damaged Bottle' },
                { value: 'Wrong Dilution', label: 'Wrong Dilution' },
                { value: 'Expired', label: 'Expired' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          )}
        />

        <Controller
          name="notes"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Incident Description & Room"
              multiline
              rows={2}
              {...field}
              error={errors.notes?.message}
              placeholder="e.g. Slipped in corridor outside Room 102..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
