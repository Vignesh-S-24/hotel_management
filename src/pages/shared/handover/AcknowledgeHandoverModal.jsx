import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import { useAcknowledgeShiftHandover } from '../../../hooks/shiftHandovers/useShiftHandoversHooks'
import { getId } from '../../../utils/apiData'
import { formatMoney, getCashCheck, getStaff } from './handoverUtils'

const NOTES_LIMIT = 1000

/** Confirms receipt with POST /shift-handovers/{id}/acknowledge. Render it only while a handover is chosen. */
export default function AcknowledgeHandoverModal({ handover, onClose }) {
  const [notes, setNotes] = useState('')
  const acknowledgeMutation = useAcknowledgeShiftHandover()
  const saving = acknowledgeMutation.isPending
  const cashCheck = getCashCheck(handover)

  const close = () => {
    if (!saving) onClose()
  }

  const handleAcknowledge = async () => {
    const acknowledgementNotes = notes.trim()
    try {
      await acknowledgeMutation.mutateAsync({
        id: getId(handover),
        data: acknowledgementNotes ? { acknowledgementNotes } : {},
      })
      onClose()
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <CommonModal
      open
      onClose={close}
      title="Acknowledge handover"
      description={handover.handoverNumber}
      footer={
        <>
          <CommonButton variant="secondary" onClick={close} disabled={saving}>
            Cancel
          </CommonButton>
          <CommonButton icon={CheckCircle2} loading={saving} onClick={handleAcknowledge}>
            Acknowledge
          </CommonButton>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-text-primary">
          You confirm receiving{' '}
          <span className="font-semibold">{formatMoney(handover.cashAvailable, handover.currency)}</span> from{' '}
          <span className="font-semibold">{getStaff(handover.handedOverBy, 'the previous shift').name}</span>, with the
          listed payments, purchases and tasks.
        </p>
        <p className={`text-sm font-medium ${cashCheck.textClass}`}>{cashCheck.label}</p>
        <CommonInput
          label="Notes (optional)"
          multiline
          rows={3}
          maxLength={NOTES_LIMIT}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="For example, a difference you found when counting the cash"
        />
      </div>
    </CommonModal>
  )
}
