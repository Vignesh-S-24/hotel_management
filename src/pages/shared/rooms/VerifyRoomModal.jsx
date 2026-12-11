import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonModal from '../../../components/common/CommonModal'

export default function VerifyRoomModal({ room, onClose, onVerify }) {
  const [remarks, setRemarks] = useState('')

  useEffect(() => {
    if (room) {
      setRemarks('')
    }
  }, [room])

  const handleDecision = async (isApproved) => {
    await onVerify(room, isApproved, remarks)
    onClose()
  }

  return (
    <CommonModal
      open={Boolean(room)}
      onClose={onClose}
      title={`Verify Room ${room?.number}`}
      description="Front Office Quality & Cleanliness Inspection"
    >
      <div className="space-y-4">
        <div className="bg-surface-muted p-3.5 rounded-xl border border-border text-xs space-y-2">
          <div>
            <span className="font-semibold text-text-primary">Cleaning Remarks:</span>{' '}
            {room?.cleaningRemarks || 'None'}
          </div>
          {room?.cleaningPhotos?.length > 0 && (
            <div>
              <span className="font-semibold block mb-1.5 text-text-primary">Attached Cleaning Photos:</span>
              <div className="flex gap-2 overflow-x-auto">
                {room.cleaningPhotos.map((p, idx) => (
                  <img
                    key={idx}
                    src={p}
                    alt="Inspection"
                    className="w-16 h-16 object-cover rounded-lg border border-border cursor-pointer"
                    onClick={() => window.open(p, '_blank')}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">
            FO Verification Remarks
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Passed inspection, amenities complete, room fresh..."
            className="field-control"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <CommonButton variant="secondary" onClick={onClose}>
            Cancel
          </CommonButton>
          <CommonButton variant="danger" icon={XCircle} onClick={() => handleDecision(false)}>
            Reclean Required
          </CommonButton>
          <CommonButton variant="success" icon={CheckCircle2} onClick={() => handleDecision(true)}>
            Approve & Mark READY
          </CommonButton>
        </div>
      </div>
    </CommonModal>
  )
}
