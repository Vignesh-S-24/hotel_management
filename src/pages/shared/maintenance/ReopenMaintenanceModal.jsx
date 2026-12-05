import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'

const reopenSchema = yup.object({
  reopenReason: yup.string().trim().required('Mandatory reopen reason is required').min(5, 'Enter at least 5 characters'),
})

export default function ReopenMaintenanceModal({ open, req, onClose, onConfirmReopen }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(reopenSchema),
    defaultValues: { reopenReason: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ reopenReason: '' })
    }
  }, [open, reset])

  const handleFormSubmit = (data) => {
    onConfirmReopen(data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(open && req)}
      onClose={onClose}
      title={`Reopen Maintenance Request: #${req?.id}`}
      footer={
        <>
          <CommonButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="reopen-form" variant="danger" size="md">
            Confirm Reopen
          </CommonButton>
        </>
      }
    >
      <form id="reopen-form" onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Controller
          name="reopenReason"
          control={control}
          render={({ field }) => (
            <CommonInput
              label="Mandatory Reopen Reason"
              required
              multiline
              rows={3}
              {...field}
              error={errors.reopenReason?.message}
              placeholder="Explain why the repair was not satisfactory..."
            />
          )}
        />
      </form>
    </CommonModal>
  )
}
