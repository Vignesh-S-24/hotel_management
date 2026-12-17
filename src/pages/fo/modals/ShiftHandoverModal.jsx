import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import CommonButton from '../../../components/common/CommonButton'
import CommonConfirmDialog from '../../../components/common/CommonConfirmDialog'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import { useRooms } from '../../../hooks/rooms/useRoomsHooks'
import { useHandoverStaff } from '../../../hooks/shiftHandovers/useHandoverStaff'
import { useCreateShiftHandover } from '../../../hooks/shiftHandovers/useShiftHandoversHooks'
import { extractList, getId } from '../../../utils/apiData'
import {
  getDefaultValues,
  getExpectedCash,
  handoverSchema,
  roundMoney,
  SHIFT_OPTIONS,
  toHandoverPayload,
  toNumber,
} from '../../shared/handover/handoverForm'
import { FormSection, PaymentFields, PurchaseFields, TaskFields } from '../../shared/handover/HandoverItemFields'
import { formatMoney, getCashCheck } from '../../shared/handover/handoverUtils'

const FORM_ID = 'shift-handover-form'

function CashSummary({ control }) {
  const [openingCash, cashCollected, cashSpent, cashAvailable, currencyText] = useWatch({
    control,
    name: ['openingCash', 'cashCollected', 'cashSpent', 'cashAvailable', 'currency'],
  })
  const currency = currencyText || undefined
  const expected = getExpectedCash({ openingCash, cashCollected, cashSpent })
  const counted = cashAvailable !== '' && cashAvailable != null
  const check = getCashCheck({ cashVariance: roundMoney(toNumber(cashAvailable) - expected), currency })

  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2 rounded-lg bg-surface-muted px-4 py-3 text-sm" aria-live="polite">
      <div>
        <dt className="text-xs text-text-secondary">Expected cash</dt>
        <dd className="font-semibold tabular-nums text-text-primary">{formatMoney(expected, currency)}</dd>
      </div>
      <div>
        <dt className="text-xs text-text-secondary">Difference</dt>
        <dd className={`font-semibold tabular-nums ${counted ? check.textClass : 'text-text-secondary'}`}>
          {counted ? check.label : 'Enter cash in hand'}
        </dd>
      </div>
    </dl>
  )
}

/** Mounted only while open, so every handover starts from a clean form. */
function HandoverForm({ latestHandover, onClose }) {
  const createMutation = useCreateShiftHandover()
  const { staffOptions, isLimited, isLoading: staffLoading, currentUserId } = useHandoverStaff(true)
  const { data: roomsRes } = useRooms({ limit: 100, sortBy: 'roomNumber', sortOrder: 'asc' })
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const form = useForm({ resolver: yupResolver(handoverSchema), defaultValues: getDefaultValues(latestHandover) })
  const {
    control,
    register,
    handleSubmit,
    getFieldState,
    resetField,
    formState: { errors, isDirty },
  } = form

  // The last handover can arrive after the form opens; never overwrite what was typed.
  const lastCash = latestHandover?.cashAvailable
  useEffect(() => {
    if (lastCash != null && !getFieldState('openingCash').isDirty) resetField('openingCash', { defaultValue: lastCash })
  }, [lastCash, getFieldState, resetField])

  const { roomOptions, roomNumbers } = useMemo(() => {
    const rooms = extractList(roomsRes, 'rooms')
    return {
      roomOptions: rooms.map((r) => ({ value: getId(r), label: `Room ${r.roomNumber}` })),
      roomNumbers: new Map(rooms.map((r) => [getId(r), String(r.roomNumber)])),
    }
  }, [roomsRes])

  const saving = createMutation.isPending
  const requestClose = () => {
    if (saving) return
    if (isDirty) setConfirmDiscard(true)
    else onClose()
  }

  const onSubmit = async (values) => {
    try {
      await createMutation.mutateAsync(toHandoverPayload(values, roomNumbers))
      onClose()
    } catch {
      /* error toast handled globally by axiosInstance; the form stays open */
    }
  }

  const receivers = staffOptions.filter((s) => s.value !== currentUserId)
  const field = (name) => ({ ...register(name), error: errors[name]?.message })

  return (
    <>
      <CommonModal
        open
        onClose={requestClose}
        size="xl"
        title="New shift handover"
        description="Count the cash and note what the next shift has to follow up."
        footer={
          <>
            <CommonButton variant="secondary" onClick={requestClose} disabled={saving}>
              Cancel
            </CommonButton>
            <CommonButton type="submit" form={FORM_ID} loading={saving}>
              Submit handover
            </CommonButton>
          </>
        }
      >
        <form
          id={FORM_ID}
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          // A submitted handover cannot be edited, so Enter in a field must not send it.
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault()
          }}
          className="space-y-5"
        >
          <FormSection title="Shift">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <CommonSelect label="Shift" placeholder="Select shift" options={SHIFT_OPTIONS} required {...field('shiftName')} />
              <CommonInput label="Shift date" type="date" required {...field('shiftDate')} />
              <CommonInput label="Start time" type="time" {...field('startTime')} />
              <CommonInput label="End time" type="time" {...field('endTime')} />
            </div>
            <CommonSelect
              label="Hand over to"
              placeholder={staffLoading ? 'Loading staff…' : 'Not assigned'}
              options={receivers}
              hint={isLimited ? 'Shows staff from earlier handovers. Only owners and supervisors can see the full staff list.' : undefined}
              {...field('handedOverTo')}
            />
          </FormSection>

          <FormSection title="Cash count">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <CommonInput
                label="Opening cash"
                type="number"
                min={0}
                step="any"
                hint={lastCash != null ? `Last handover: ${formatMoney(lastCash, latestHandover.currency)}` : undefined}
                {...field('openingCash')}
              />
              <CommonInput label="Cash collected" type="number" min={0} step="any" required {...field('cashCollected')} />
              <CommonInput label="Cash spent" type="number" min={0} step="any" {...field('cashSpent')} />
              <CommonInput label="Cash in hand" type="number" min={0} step="any" required {...field('cashAvailable')} />
              <CommonInput label="Currency" maxLength={10} required {...field('currency')} />
            </div>
            <CashSummary control={control} />
          </FormSection>

          <PaymentFields form={form} roomOptions={roomOptions} />
          <PurchaseFields form={form} />
          <TaskFields form={form} roomOptions={roomOptions} staffOptions={staffOptions} />

          <FormSection title="Notes">
            <CommonInput multiline rows={3} aria-label="Notes" placeholder="Anything else the next shift should know" {...field('notes')} />
          </FormSection>
        </form>
      </CommonModal>

      <CommonConfirmDialog
        open={confirmDiscard}
        title="Discard this handover?"
        message="What you entered has not been submitted and will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  )
}

export default function ShiftHandoverModal({ open, ...props }) {
  return open ? <HandoverForm {...props} /> : null
}
