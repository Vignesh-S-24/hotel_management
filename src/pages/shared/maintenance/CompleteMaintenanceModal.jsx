import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const completeSchema = yup.object({
  workDoneRemarks: yup.string().trim().required('Resolution remarks are required').min(5, 'Enter at least 5 characters'),
  materialsUsed: yup.string().trim(),
})

export default function CompleteMaintenanceModal({ open, req, onClose, onConfirmComplete }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(completeSchema),
    defaultValues: { workDoneRemarks: '', materialsUsed: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ workDoneRemarks: '', materialsUsed: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onConfirmComplete(data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && req)}
      onClose={onClose}
      title={`Complete Maintenance Work: #${req?.id}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="complete-maintenance-form" size="md">
            Submit Completion
          </CommonButton>
        </>
      }
    >
      <form id="complete-maintenance-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="workDoneRemarks"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Work Done / Resolution Remarks"
              required
              multiline
              rows={3}
              {...field}
              error={errors.workDoneRemarks?.message}
              placeholder="Describe the repair actions taken..."
            />
          )}
        />

        <Controller
          name="materialsUsed"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Materials / Replacement Parts Used"
              {...field}
              error={errors.materialsUsed?.message}
              placeholder="e.g. 1x Washer, 2m PVC pipe, 1x 15A switch..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
