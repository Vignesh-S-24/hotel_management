import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import { ROOM_STATUS, ROOM_STATUS_LABELS } from '../../../utils/constants'

export default function UpdateRoomStatusModal({
  statusModal,
  onClose,
  onChangeNotes,
  onConfirm,
  loading = false,
}) {
  return (
    <CommonModal
      open={Boolean(statusModal)}
      onClose={onClose}
      title={statusModal ? `Update Room ${statusModal.room.number} Status` : 'Update Status'}
    >
      {statusModal && (
        <form onSubmit={onConfirm} className="space-y-4">
          <div className="text-xs text-text-secondary">
            New status:{' '}
            <strong className="text-text-primary">
              {statusModal.status === ROOM_STATUS.NOT_AVAILABLE
                ? 'Occupied'
                : ROOM_STATUS_LABELS[statusModal.status] || statusModal.status}
            </strong>
          </div>
          <CommonInput
            label="Notes"
            placeholder="Enter reason or notes for status change"
            value={statusModal.notes}
            onChange={(e) => onChangeNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <CommonButton type="button" variant="secondary" onClick={onClose}>
              Cancel
            </CommonButton>
            <CommonButton type="submit" loading={loading}>
              Confirm
            </CommonButton>
          </div>
        </form>
      )}
    </CommonModal>
  )
}
