import { useEffect, useState } from 'react'
import { BadgeCheck, CircleCheck, RotateCcw, UserCheck } from 'lucide-react'
import CommonButton from '../../../components/common/CommonButton'
import CommonInput from '../../../components/common/CommonInput'
import CommonModal from '../../../components/common/CommonModal'
import CommonSelect from '../../../components/common/CommonSelect'
import {
  useAssignMaintenance,
  useCompleteMaintenance,
  useVerifyMaintenance,
} from '../../../hooks/maintenance/useMaintenanceHooks'
import { getId } from '../../../utils/apiData'
import { formatStatusLabel } from '../../../utils/formatStatus'

/**
 * One modal for every ticket transition that takes input:
 *  assign   → POST /maintenance/:id/assign   { assignedTo, note }
 *  complete → POST /maintenance/:id/complete { note }
 *  verify   → POST /maintenance/:id/verify   { decision: 'verify', note }
 *  reopen   → POST /maintenance/:id/verify   { decision: 'reopen', note }
 */
const MODES = {
  assign: {
    title: 'Assign technician',
    icon: UserCheck,
    iconCls: 'bg-info-soft text-info',
    submit: 'Assign',
    variant: 'primary',
    noteLabel: 'Note for the technician',
    notePlaceholder: 'Optional — e.g. bring a spare valve',
    noteRequired: false,
  },
  complete: {
    title: 'Mark work completed',
    icon: CircleCheck,
    iconCls: 'bg-success-soft text-success',
    submit: 'Mark completed',
    variant: 'success',
    noteLabel: 'Work done',
    notePlaceholder: 'What was fixed, parts replaced, anything to watch…',
    noteRequired: true,
  },
  verify: {
    title: 'Verify & close ticket',
    icon: BadgeCheck,
    iconCls: 'bg-success-soft text-success',
    submit: 'Verify & close',
    variant: 'success',
    noteLabel: 'Verification note',
    notePlaceholder: 'Optional',
    noteRequired: false,
  },
  reopen: {
    title: 'Reopen ticket',
    icon: RotateCcw,
    iconCls: 'bg-error-soft text-error',
    submit: 'Reopen ticket',
    variant: 'danger',
    noteLabel: 'Reason for reopening',
    notePlaceholder: 'What is still wrong?',
    noteRequired: true,
  },
}

export default function MaintenanceActionModal({ mode, ticket, staff = [], onClose, onDone }) {
  const cfg = MODES[mode]
  const assignMutation = useAssignMaintenance()
  const completeMutation = useCompleteMaintenance()
  const verifyMutation = useVerifyMaintenance()

  const [assignee, setAssignee] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const open = Boolean(cfg && ticket)
  useEffect(() => {
    if (open) {
      setAssignee(getId(ticket?.assignedTo) || (typeof ticket?.assignedTo === 'string' ? ticket.assignedTo : '') || '')
      setNote('')
      setError('')
    }
  }, [open, ticket])

  if (!open) return null
  const Icon = cfg.icon
  const id = getId(ticket)
  const pending = assignMutation.isPending || completeMutation.isPending || verifyMutation.isPending

  const submit = async (e) => {
    e.preventDefault()
    const trimmed = note.trim()
    if (mode === 'assign' && !assignee) return setError('Choose who should handle this ticket.')
    if (cfg.noteRequired && trimmed.length < 5) return setError('Please write at least 5 characters.')
    setError('')
    const withNote = trimmed ? { note: trimmed } : {}
    try {
      if (mode === 'assign') await assignMutation.mutateAsync({ id, data: { assignedTo: assignee, ...withNote } })
      if (mode === 'complete') await completeMutation.mutateAsync({ id, data: withNote })
      if (mode === 'verify') await verifyMutation.mutateAsync({ id, data: { decision: 'verify', ...withNote } })
      if (mode === 'reopen') await verifyMutation.mutateAsync({ id, data: { decision: 'reopen', ...withNote } })
      onDone?.(mode)
      onClose()
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  return (
    <CommonModal
      open
      onClose={onClose}
      size="sm"
      title={cfg.title}
      description={[ticket.ticketNumber, ticket.title].filter(Boolean).join(' · ')}
      footer={
        <>
          <CommonButton variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </CommonButton>
          <CommonButton type="submit" form="maintenance-action-form" variant={cfg.variant} loading={pending}>
            {cfg.submit}
          </CommonButton>
        </>
      }
    >
      <form id="maintenance-action-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-start gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cfg.iconCls}`}>
            <Icon className="h-4 w-4" aria-hidden />
          </span>
          <p className="text-sm text-text-secondary">
            {mode === 'assign' && 'The selected person will see this ticket in their queue.'}
            {mode === 'complete' && 'A supervisor will review the work before the ticket is closed.'}
            {mode === 'verify' && 'Confirm the repair is done properly. The ticket will be closed.'}
            {mode === 'reopen' && 'The ticket goes back to the technician with your reason.'}
          </p>
        </div>

        {mode === 'assign' && (
          <CommonSelect
            label="Assign to"
            placeholder={staff.length ? 'Select staff' : 'No staff available'}
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            options={staff.map((u) => ({
              value: getId(u),
              label: `${u.name}${u.role ? ` · ${formatStatusLabel(u.role)}` : ''}`,
            }))}
          />
        )}

        <CommonInput
          label={`${cfg.noteLabel}${cfg.noteRequired ? '' : ' (optional)'}`}
          multiline
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={cfg.notePlaceholder}
          data-autofocus={mode !== 'assign' ? true : undefined}
        />

        {error && <p className="text-xs font-medium text-error">{error}</p>}
      </form>
    </CommonModal>
  )
}
