import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonModal from '../../../components/common/CommonModal'
import { CLEANING_TYPE_LABELS } from '../../../utils/constants'

const schema = yup.object({
  remarks: yup.string().trim(),
})

export default function SubmitRoomCleaningModal({ room, onClose, onSubmitCleaning }) {
  const { control, handleSubmit, reset } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { remarks: '' },
  })

  useEffect(() => {
    if (room) {
      reset({ remarks: '' })
    }
  }, [room, reset])

  const handleFormSubmit = (data) => {
    onSubmitCleaning(room, data)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(room)}
      onClose={onClose}
      title={`Complete Room ${room?.number} Cleaning`}
      description={`Type: ${CLEANING_TYPE_LABELS[room?.cleaningType]}`}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">
            Housekeeping Remarks
          </label>
          <Controller
            name="remarks"
            control={control}
            render={({ field }) => (
              <textarea
                rows={2}
                {...field}
                placeholder="Linens replaced, bathroom descaled, tea amenities refilled..."
                className="field-control"
              />
            )}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-text-primary block mb-1.5">
            Cleaning Checklist Verified
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs text-text">
            {['Bed Linen Changed', 'Bathroom Sanitized', 'Towels Replaced', 'Amenities Restocked'].map((item) => (
              <label key={item} className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted/50 px-3 py-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded border-border text-primary focus:ring-primary" />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" variant="success">
            Submit for FO Verification
          </CommonButton>
        </div>
      </form>
    </CommonModal>
  )
}
