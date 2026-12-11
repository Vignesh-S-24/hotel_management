import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  Check,
  Copy,
  MapPin,
  PackageCheck,
  Pencil,
  RotateCcw,
  Send,
  Shirt,
  Sparkles,
  StickyNote,
  Trash2,
  UserRound,
  Workflow,
} from 'lucide-react'
import { ROLES } from '../../utils/constants'
import { extractItem, extractList, getId } from '../../utils/apiData'
import { useAuth } from '../../context/AuthContext'
import { useUsers } from '../../hooks/users/useUsersHooks'
import {
  useDeleteLaundryBatch,
  useLaundryBatch,
  useMarkLaundryFresh,
  useReturnLaundryBatch,
  useSendLaundryBatch,
  useUpdateLaundryBatch,
} from '../../hooks/laundry/useLaundryHooks'
import CommonBadge from '../../components/common/CommonBadge'
import CommonButton from '../../components/common/CommonButton'
import CommonConfirmDialog from '../../components/common/CommonConfirmDialog'
import CommonEmptyState from '../../components/common/CommonEmptyState'
import CommonInput from '../../components/common/CommonInput'
import DispatchLaundryModal from './laundry/DispatchLaundryModal'
import ReturnLaundryModal from './laundry/ReturnLaundryModal'
import EditLaundryBatchModal from './laundry/EditLaundryBatchModal'
import {
  BatchDates,
  BatchNotes,
  BatchPeople,
  BatchQuantities,
  BatchStepper,
  BatchTimeline,
  Card,
  LaundryDetailSkeleton,
  usePeopleResolver,
} from './laundry/LaundryBatchSections'
import { canMarkFresh, canReturn, canSend, itemTypeLabel, normalizeBatch, statusLabel, statusTone } from './laundry/laundryUtils'

function CopyBatchNumber({ value }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard unavailable — ignore */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-xs tracking-wide text-text-secondary hover:bg-surface-muted hover:text-text-primary"
      title="Copy batch number"
    >
      {value}
      {copied ? <Check className="h-3.5 w-3.5 text-success" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      <span className="sr-only">{copied ? 'Copied' : 'Copy batch number'}</span>
    </button>
  )
}

export default function LaundryDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  // Stops the detail query refetching (and 404-ing) while the batch is being deleted.
  const [isDeleting, setIsDeleting] = useState(false)
  const detailQuery = useLaundryBatch(id, { enabled: Boolean(id) && !isDeleting })
  const batch = useMemo(() => {
    const raw = extractItem(detailQuery.data, 'batch', 'laundry', 'laundryBatch')
    return raw && getId(raw) ? normalizeBatch(raw) : null
  }, [detailQuery.data])

  const canManageStaff = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR
  const { data: hkUsersRes } = useUsers({ role: ROLES.HK }, { enabled: canManageStaff })
  const staff = useMemo(
    () => extractList(hkUsersRes, 'users').map((u) => ({ ...u, id: getId(u), name: u.name || u.email })),
    [hkUsersRes],
  )
  const resolve = usePeopleResolver(batch, staff)

  const updateMutation = useUpdateLaundryBatch()
  const deleteMutation = useDeleteLaundryBatch()
  const sendMutation = useSendLaundryBatch()
  const returnMutation = useReturnLaundryBatch()
  const freshMutation = useMarkLaundryFresh()

  const [dispatchOpen, setDispatchOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [freshOpen, setFreshOpen] = useState(false)
  const [freshNote, setFreshNote] = useState('')

  // Each handler returns true on success so the modal knows to close.
  const run = async (fn) => {
    try {
      await fn()
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  const handleDispatch = (data) =>
    run(() =>
      sendMutation.mutateAsync({
        id: data.batchId,
        data: {
          sentQuantity: Number(data.sentQuantity),
          vendorName: data.vendorName,
          ...(data.note ? { note: data.note } : {}),
        },
      }),
    )

  const handleReturn = (data) =>
    run(() =>
      returnMutation.mutateAsync({
        id: data.batchId,
        data: {
          returnedQuantity: Number(data.returnedQuantity),
          damagedQuantity: Number(data.damagedQuantity || 0),
          ...(data.note ? { note: data.note } : {}),
        },
      }),
    )

  const handleUpdate = (data) =>
    run(() =>
      updateMutation.mutateAsync({
        id: batch.id,
        data: {
          ...(data.assignedTo ? { assignedTo: data.assignedTo } : {}),
          vendorName: data.vendorName,
          notes: data.notes,
        },
      }),
    )

  const handleMarkFresh = async () => {
    const ok = await run(() => freshMutation.mutateAsync({ id: batch.id, data: freshNote ? { note: freshNote } : {} }))
    if (ok) {
      setFreshOpen(false)
      setFreshNote('')
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    const ok = await run(() => deleteMutation.mutateAsync(batch.id))
    if (ok) navigate('/laundry', { replace: true })
    else setIsDeleting(false)
  }

  const backLink = (
    <Link
      to="/laundry"
      className="inline-flex items-center gap-1.5 text-sm text-text-secondary transition-colors hover:text-text-primary"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Back to laundry
    </Link>
  )

  if (detailQuery.isError) {
    return (
      <div className="space-y-5">
        {backLink}
        <div className="card">
          <CommonEmptyState
            variant="error"
            title="Couldn't load this laundry batch"
            description="It may have been deleted, or the connection dropped."
            action={
              <div className="flex gap-2">
                <CommonButton variant="secondary" to="/laundry">
                  Back to laundry
                </CommonButton>
                <CommonButton onClick={() => detailQuery.refetch()}>Retry</CommonButton>
              </div>
            }
          />
        </div>
      </div>
    )
  }

  if (detailQuery.isLoading || !batch) return <LaundryDetailSkeleton />

  return (
    <div className="space-y-5">
      {backLink}

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Shirt className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-text-primary">{itemTypeLabel(batch.itemType)} batch</h1>
              <CommonBadge tone={statusTone(batch.status)} dot>
                {statusLabel(batch.status)}
              </CommonBadge>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
              <span className="-ml-1.5">
                <CopyBatchNumber value={batch.batchNumber || batch.id} />
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                {batch.roomNumber ? `Room ${batch.roomNumber}` : 'General stock'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSend(batch) && (
            <CommonButton icon={Send} onClick={() => setDispatchOpen(true)}>
              Send for laundry
            </CommonButton>
          )}
          {canReturn(batch) && (
            <CommonButton variant="success" icon={RotateCcw} onClick={() => setReturnOpen(true)}>
              Receive return
            </CommonButton>
          )}
          {canMarkFresh(batch) && (
            <CommonButton variant="success" icon={Sparkles} onClick={() => setFreshOpen(true)}>
              Mark fresh
            </CommonButton>
          )}
          <CommonButton variant="outline" icon={Pencil} onClick={() => setEditOpen(true)}>
            Edit
          </CommonButton>
          <CommonButton
            variant="outline"
            icon={Trash2}
            className="text-error hover:border-error/40 hover:bg-error-soft"
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </CommonButton>
        </div>
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card icon={Workflow} title="Progress">
            <BatchStepper status={batch.status} />
          </Card>

          <Card
            icon={PackageCheck}
            title="Quantities"
            right={<span className="text-xs tabular-nums text-text-secondary">{batch.totalQuantity} pcs in batch</span>}
          >
            <BatchQuantities batch={batch} />
          </Card>

          <Card
            icon={Activity}
            title="Activity timeline"
            right={<span className="text-xs text-text-secondary">{batch.history?.length || 0} events</span>}
          >
            <BatchTimeline history={batch.history} resolve={resolve} />
          </Card>
        </div>

        <aside className="space-y-5">
          <Card icon={UserRound} title="People & vendor">
            <BatchPeople batch={batch} resolve={resolve} />
          </Card>
          <Card icon={CalendarClock} title="Key dates">
            <BatchDates batch={batch} />
          </Card>
          <Card icon={StickyNote} title="Notes">
            <BatchNotes notes={batch.notes} />
          </Card>
        </aside>
      </div>

      {/* Modals */}
      <DispatchLaundryModal
        open={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        batches={[batch]}
        defaultBatchId={batch.id}
        onDispatch={handleDispatch}
      />
      <ReturnLaundryModal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        batches={[batch]}
        defaultBatchId={batch.id}
        onReturn={handleReturn}
      />
      <EditLaundryBatchModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        batch={batch}
        staff={staff}
        onSave={handleUpdate}
      />
      <CommonConfirmDialog
        open={freshOpen}
        title="Mark batch as fresh?"
        message={`${itemTypeLabel(batch.itemType)} · ${batch.returnedQuantity} pcs returned. Fresh items go back into usable stock.`}
        confirmLabel="Mark Fresh"
        tone="primary"
        loading={freshMutation.isPending}
        onConfirm={handleMarkFresh}
        onCancel={() => {
          setFreshOpen(false)
          setFreshNote('')
        }}
      >
        <CommonInput label="Note" value={freshNote} onChange={(e) => setFreshNote(e.target.value)} placeholder="Optional" />
      </CommonConfirmDialog>
      <CommonConfirmDialog
        open={deleteOpen}
        title="Delete laundry batch?"
        message={`${itemTypeLabel(batch.itemType)} · ${batch.totalQuantity} pcs. This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}
