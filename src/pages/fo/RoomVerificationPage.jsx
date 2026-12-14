import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowRightLeft,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Plus,
  Search,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import { can, MODULES, ACTIONS } from '../../utils/permissions'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import { useRoomVerifications, useVerifyRoom } from '../../hooks/roomVerification/useRoomVerificationHooks'
import { useDebounce } from '../../hooks/useDebounce'
import { useUsers } from '../../hooks/users/useUsersHooks'
import { ROLES, ROOM_STATUS } from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonTable from '../../components/common/CommonTable'
import CommonDrawer from '../../components/common/CommonDrawer'
import CommonSelect from '../../components/common/CommonSelect'
import { Skeleton } from '../../components/common/CommonLoader'
import ShiftHandoverModal from './modals/ShiftHandoverModal'
import VerifyRoomDrawer from './modals/VerifyRoomDrawer'
import {
  INSPECTION_ITEMS,
  ROOM_STATUS_TONES,
  formatDateTime,
  isToday,
  normalizeRoom,
  readList,
  readMeta,
  resultMeta,
  roomStatusLabel,
  timeAgo,
} from './verificationUtils'

const DEFAULT_PAGE_SIZE = 10

const ROOM_FILTERS = [
  { value: '', label: 'All' },
  { value: ROOM_STATUS.INSPECTION_PENDING, label: 'Inspection pending' },
  { value: ROOM_STATUS.RE_CLEANING_REQUIRED, label: 'Re-cleaning' },
  { value: ROOM_STATUS.CLEANING_ASSIGNED, label: 'Cleaning assigned' },
  { value: ROOM_STATUS.CLEANING_IN_PROGRESS, label: 'Cleaning' },
  { value: ROOM_STATUS.READY, label: 'Ready' },
]

const RESULT_FILTERS = [
  { value: '', label: 'All' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

export default function RoomVerificationPage() {
  const { user } = useAuth()
  const { shiftHandovers = [], recordShiftHandover } = useData()
  const [activeTab, setActiveTab] = useState('verify')

  // ---------- Queries ----------
  // Inspection queue: GET /rooms?status=inspection_pending
  const { data: pendingRes, isLoading: pendingLoading } = useRooms({
    status: ROOM_STATUS.INSPECTION_PENDING,
    limit: 100,
    sortBy: 'lastCleanedAt',
    sortOrder: 'asc',
  })
  const pendingRooms = useMemo(() => readList(pendingRes).map(normalizeRoom), [pendingRes])
  const pendingTotal = readMeta(pendingRes)?.total ?? pendingRooms.length

  // Ready count for the stats strip: GET /rooms?status=ready&limit=1 → meta.total
  const { data: readyRes } = useRooms({ status: ROOM_STATUS.READY, limit: 1 })
  const readyTotal = readMeta(readyRes)?.total ?? readList(readyRes).length

  // Today's results: GET /room-verification?limit=100
  const { data: recentRes } = useRoomVerifications({ limit: 100 })
  const today = readList(recentRes).filter((v) => isToday(v.verifiedAt || v.createdAt))
  const approvedToday = today.filter((v) => v.result === 'approved').length
  const rejectedToday = today.filter((v) => v.result === 'rejected').length

  // ---------- Verify ----------
  const verifyMutation = useVerifyRoom()
  const [inspectRoom, setInspectRoom] = useState(null)
  const [quickApprovingId, setQuickApprovingId] = useState(null)

  const sendVerification = async (room, payload) => {
    await verifyMutation.mutateAsync({ roomId: room.id, data: payload })
  }

  const handleQuickApprove = async (room) => {
    setQuickApprovingId(room.id)
    try {
      await sendVerification(room, {
        result: 'approved',
        checklist: INSPECTION_ITEMS.map((item) => ({ item, passed: true })),
      })
    } catch {
      /* error toast handled globally by axiosInstance */
    } finally {
      setQuickApprovingId(null)
    }
  }

  const handleInspectSubmit = async (payload) => {
    try {
      await sendVerification(inspectRoom, payload)
      if (payload.result === 'rejected') toast.warning(`Room ${inspectRoom.number} sent back for re-cleaning`)
      setInspectRoom(null)
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  // ---------- Handover (local only: the API has no handover endpoint) ----------
  const [showHandoverModal, setShowHandoverModal] = useState(false)
  const handleCreateHandover = (data) => {
    recordShiftHandover({
      outgoingStaff: user?.name || 'Front Office',
      incomingStaff: data.incomingStaff,
      shift: data.shiftType,
      pendingCheckouts: String(data.pendingCheckouts),
      openComplaints: String(data.openComplaints),
      handoverNotes: data.handoverNotes,
    })
    toast.success('Shift handover saved')
  }

  const tabs = [
    { key: 'verify', label: 'Verify rooms', icon: ShieldCheck, count: pendingTotal },
    { key: 'history', label: 'History', icon: History },
    { key: 'handover', label: 'Shift handover', icon: ArrowRightLeft, count: shiftHandovers.length },
  ]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary sm:text-2xl">Room Verification</h1>
          <p className="text-sm text-text-secondary">
            Inspect cleaned rooms, approve them for guests or send them back, and hand over your shift.
          </p>
        </div>
        {activeTab === 'handover' && (
          <CommonButton icon={Plus} onClick={() => setShowHandoverModal(true)}>
            New handover
          </CommonButton>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Stat icon={ClipboardCheck} tone="violet" label="Waiting for inspection" value={pendingTotal} />
        <Stat icon={CheckCircle2} tone="success" label="Approved today" value={approvedToday} />
        <Stat icon={XCircle} tone="error" label="Sent back today" value={rejectedToday} />
        <Stat icon={BedDouble} tone="primary" label="Rooms ready" value={readyTotal} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-border no-scrollbar" role="tablist">
        {tabs.map(({ key, label, icon: Icon, count }) => {
          const active = activeTab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(key)}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                active ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
              {typeof count === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-px text-[11px] font-semibold ${
                    active ? 'bg-primary text-white' : 'bg-surface-muted text-text-secondary'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {activeTab === 'verify' && (
        <div className="space-y-6">
          {/* Queue: hidden when no room is waiting */}
          {(pendingLoading || pendingRooms.length > 0) && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-text-primary">Waiting for inspection</h2>
                <span className="text-xs text-text-secondary">Oldest first</span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {pendingLoading ? (
                  <>
                    <Skeleton className="h-36 rounded-xl" />
                    <Skeleton className="h-36 rounded-xl" />
                  </>
                ) : (
                  pendingRooms.map((room) => (
                    <PendingRoomCard
                      key={room.id}
                      room={room}
                      approving={quickApprovingId === room.id}
                      disabled={verifyMutation.isPending}
                      onInspect={() => setInspectRoom(room)}
                      onApprove={() => handleQuickApprove(room)}
                    />
                  ))
                )}
              </div>
            </section>
          )}

          <RoomsBoard />
        </div>
      )}

      {activeTab === 'history' && <VerificationHistory />}

      {activeTab === 'handover' && (
        <HandoverList handovers={shiftHandovers} onNew={() => setShowHandoverModal(true)} />
      )}

      <VerifyRoomDrawer
        open={Boolean(inspectRoom)}
        room={inspectRoom}
        onClose={() => setInspectRoom(null)}
        onSubmit={handleInspectSubmit}
        submitting={verifyMutation.isPending}
      />

      <ShiftHandoverModal
        open={showHandoverModal}
        onClose={() => setShowHandoverModal(false)}
        onSaveHandover={handleCreateHandover}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Stat({ icon: Icon, tone, label, value }) {
  const tones = {
    violet: 'bg-violet-soft text-violet',
    success: 'bg-success-soft text-success',
    error: 'bg-error-soft text-error',
    primary: 'bg-primary-soft text-primary',
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-card">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <div className="text-xl font-bold leading-tight tabular-nums text-text-primary">{value ?? '—'}</div>
        <div className="truncate text-xs text-text-secondary">{label}</div>
      </div>
    </div>
  )
}

function PendingRoomCard({ room, approving, disabled, onInspect, onApprove }) {
  return (
    <div className="flex flex-col rounded-xl border border-violet/25 bg-surface shadow-card">
      <div className="flex items-start gap-3 p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-soft text-base font-bold text-violet">
          {room.number}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-sm font-semibold text-text-primary">Room {room.number}</h3>
            <CommonBadge tone="violet" dot>
              Pending
            </CommonBadge>
          </div>
          <p className="text-xs capitalize text-text-secondary">
            {room.type || '—'} · Floor {room.floor ?? '—'}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5" aria-hidden />
              {room.assignedHousekeeper?.name || 'Unassigned'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              Cleaned {timeAgo(room.lastCleanedAt)}
            </span>
          </div>
          {room.notes && <p className="mt-2 truncate text-xs italic text-text-secondary">“{room.notes}”</p>}
        </div>
      </div>
      <div className="mt-auto flex gap-2 border-t border-border p-3">
        <CommonButton variant="secondary" icon={ClipboardCheck} onClick={onInspect} disabled={disabled} className="flex-1">
          Inspect
        </CommonButton>
        {can(useAuth().user, MODULES.ROOM_VERIFICATION, ACTIONS.VERIFY) && (
          <CommonButton
            variant="success"
            icon={CheckCircle2}
            onClick={onApprove}
            loading={approving}
            disabled={disabled && !approving}
            className="flex-1"
          >
            Approve
          </CommonButton>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function RoomsBoard() {
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const debounced = useDebounce(search, 300)

  const { data, isLoading } = useRooms({
    page,
    limit: pageSize,
    status: status || undefined,
    search: debounced.trim() || undefined,
    sortBy: 'roomNumber',
    sortOrder: 'asc',
  })
  const rooms = readList(data).map(normalizeRoom)
  const meta = readMeta(data)

  const changeFilter = (fn) => {
    fn()
    setPage(1)
  }

  return (
    <section className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold text-text-primary">All rooms</h2>
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" aria-hidden />
          <input
            value={search}
            onChange={(e) => changeFilter(() => setSearch(e.target.value))}
            placeholder="Search room number"
            className="field-control py-1.5 pl-9 text-sm"
            aria-label="Search rooms"
          />
        </div>
      </div>
      <FilterChips options={ROOM_FILTERS} value={status} onChange={(v) => changeFilter(() => setStatus(v))} />

      <CommonTable
        loading={isLoading}
        rows={rooms}
        rowKey="id"
        pagination={paginationProps(meta, page, pageSize, rooms.length, setPage, setPageSize)}
        columns={[
          {
            key: 'number',
            header: 'Room',
            primary: true,
            render: (r) => <span className="font-semibold text-text-primary">Room {r.number}</span>,
          },
          {
            key: 'type',
            header: 'Type · Floor',
            render: (r) => <span className="capitalize">{`${r.type || '—'} · Floor ${r.floor ?? '—'}`}</span>,
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <CommonBadge tone={ROOM_STATUS_TONES[r.status] || 'neutral'} dot>
                {roomStatusLabel(r.status)}
              </CommonBadge>
            ),
          },
          {
            key: 'hk',
            header: 'Housekeeper',
            render: (r) => r.assignedHousekeeper?.name || '—',
          },
          {
            key: 'lastCleanedAt',
            header: 'Last cleaned',
            render: (r) => <span className="text-text-secondary">{timeAgo(r.lastCleanedAt)}</span>,
          },
          {
            key: 'lastVerifiedAt',
            header: 'Last verified',
            render: (r) => <span className="text-text-secondary">{timeAgo(r.lastVerifiedAt)}</span>,
          },
        ]}
      />
    </section>
  )
}

/* ------------------------------------------------------------------ */

function VerificationHistory() {
  const [result, setResult] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [selected, setSelected] = useState(null)
  const [roomId, setRoomId] = useState('')
  const [inspectorId, setInspectorId] = useState('')
  const { user } = useAuth()
  const isManager = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  // GET /room-verification?page&limit&roomId&inspectorId&result
  const { data, isLoading } = useRoomVerifications({
    page,
    limit: pageSize,
    result,
    roomId,
    inspectorId,
  })

  // Filter options: every room, and (for managers, who can list users) the inspectors
  const { data: roomsRes } = useRooms({ limit: 100, sortBy: 'roomNumber', sortOrder: 'asc' })
  const roomOptions = useMemo(
    () =>
      readList(roomsRes)
        .map(normalizeRoom)
        .map((r) => ({ value: r.id, label: `Room ${r.number}` }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    [roomsRes],
  )
  const { data: inspectorsRes } = useUsers({ limit: 100 }, { enabled: isManager })
  const inspectorOptions = useMemo(
    () =>
      readList(inspectorsRes)
        .filter((u) => [ROLES.FO, ROLES.SUPERVISOR, ROLES.OWNER].includes(u.role))
        .map((u) => ({ value: u._id || u.id, label: `${u.name}${u.employeeId ? ` · ${u.employeeId}` : ''}` })),
    [inspectorsRes],
  )
  const changeFilter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }
  const rows = readList(data).map((v) => ({ ...v, id: v._id || v.id }))
  const meta = readMeta(data)

  return (
    <section className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold text-text-primary">Verification history</h2>
        {meta?.total !== undefined && <span className="text-xs text-text-secondary">{meta.total} records</span>}
      </div>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <FilterChips
          options={RESULT_FILTERS}
          value={result}
          onChange={(v) => {
            setResult(v)
            setPage(1)
          }}
        />
        <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
          <CommonSelect
            aria-label="Filter by room"
            value={roomId}
            onChange={changeFilter(setRoomId)}
            placeholder="All rooms"
            options={roomOptions}
            className="lg:w-36"
          />
          {isManager && (
            <CommonSelect
              aria-label="Filter by inspector"
              value={inspectorId}
              onChange={changeFilter(setInspectorId)}
              placeholder="All inspectors"
              options={inspectorOptions}
              className="lg:w-44"
            />
          )}
        </div>
      </div>

      <CommonTable
        loading={isLoading}
        rows={rows}
        rowKey="id"
        onRowClick={setSelected}
        pagination={paginationProps(meta, page, pageSize, rows.length, setPage, setPageSize)}
        columns={[
          {
            key: 'room',
            header: 'Room',
            primary: true,
            render: (v) => (
              <span className="font-semibold text-text-primary">
                Room {v.room?.roomNumber || '—'}
                <span className="font-normal text-text-secondary"> · Floor {v.room?.floor ?? '—'}</span>
              </span>
            ),
          },
          {
            key: 'result',
            header: 'Result',
            render: (v) => {
              const m = resultMeta(v.result)
              return (
                <CommonBadge tone={m.tone} dot>
                  {m.label}
                </CommonBadge>
              )
            },
          },
          {
            key: 'change',
            header: 'Status change',
            render: (v) => (
              <span className="inline-flex items-center gap-1 text-text-secondary">
                {roomStatusLabel(v.previousStatus)}
                <ArrowRight className="h-3 w-3" aria-hidden />
                <span className="font-medium text-text-primary">{roomStatusLabel(v.newStatus)}</span>
              </span>
            ),
          },
          {
            key: 'inspector',
            header: 'Inspected by',
            render: (v) => v.inspector?.name || '—',
          },
          {
            key: 'comments',
            header: 'Comments',
            mobile: false,
            render: (v) => <span className="line-clamp-1 max-w-[220px] text-text-secondary">{v.comments || '—'}</span>,
          },
          {
            key: 'verifiedAt',
            header: 'When',
            render: (v) => <span className="text-text-secondary">{formatDateTime(v.verifiedAt || v.createdAt)}</span>,
          },
        ]}
      />

      <CommonDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Room ${selected?.room?.roomNumber ?? ''} verification`}
        description={selected ? formatDateTime(selected.verifiedAt || selected.createdAt) : ''}
        footer={
          <CommonButton variant="secondary" onClick={() => setSelected(null)}>
            Close
          </CommonButton>
        }
      >
        {selected && <VerificationDetail record={selected} />}
      </CommonDrawer>
    </section>
  )
}

function VerificationDetail({ record }) {
  const m = resultMeta(record.result)
  const checklist = Array.isArray(record.checklist) ? record.checklist : []
  return (
    <div className="space-y-4 text-sm">
      <CommonBadge tone={m.tone} dot>
        {m.label}
      </CommonBadge>
      <dl className="divide-y divide-border rounded-xl border border-border">
        {[
          ['Room', `Room ${record.room?.roomNumber || '—'} · Floor ${record.room?.floor ?? '—'}`],
          ['Inspected by', record.inspector?.name || '—'],
          ['Status', `${roomStatusLabel(record.previousStatus)} → ${roomStatusLabel(record.newStatus)}`],
          ['Room now', roomStatusLabel(record.room?.status)],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 px-3 py-2.5">
            <dt className="text-text-secondary">{k}</dt>
            <dd className="text-right font-medium text-text-primary">{v}</dd>
          </div>
        ))}
      </dl>

      {checklist.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">Inspection checklist</h3>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {checklist.map((c, i) => (
              <li key={`${c.item}-${i}`} className="flex items-start gap-2.5 px-3 py-2">
                {c.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="Passed" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-label="Failed" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-text-primary">{c.item}</span>
                  {c.remarks && <span className="block text-xs text-text-secondary">{c.remarks}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {record.comments && (
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-secondary">Comments</h3>
          <p className="rounded-xl border border-border bg-surface-muted p-3 text-text-primary">{record.comments}</p>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function HandoverList({ handovers, onNew }) {
  if (handovers.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center">
        <ArrowRightLeft className="h-8 w-8 text-text-secondary/50" aria-hidden />
        <p className="text-sm font-semibold text-text-primary">No handovers yet</p>
        <p className="text-xs text-text-secondary">Leave notes for the next shift: pending checkouts, complaints, anything to follow up.</p>
        <CommonButton icon={Plus} size="sm" onClick={onNew} className="mt-1">
          New handover
        </CommonButton>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {handovers.map((h) => (
        <div key={h.id} className="rounded-xl border border-border bg-surface p-4 shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <CommonBadge tone="primary">{h.shift}</CommonBadge>
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-text-primary">
                <span className="font-semibold">{h.outgoingStaff}</span>
                <ArrowRight className="h-3.5 w-3.5 text-text-secondary" aria-hidden />
                <span className="font-semibold">{h.incomingStaff}</span>
              </p>
            </div>
            <span className="shrink-0 text-xs text-text-secondary">{formatDateTime(h.timestamp)}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-surface-muted px-3 py-2">
              <div className="text-lg font-bold tabular-nums text-text-primary">{h.pendingCheckouts}</div>
              <div className="text-[11px] text-text-secondary">Pending checkouts</div>
            </div>
            <div className="rounded-lg bg-surface-muted px-3 py-2">
              <div className="text-lg font-bold tabular-nums text-text-primary">{h.openComplaints}</div>
              <div className="text-[11px] text-text-secondary">Open complaints</div>
            </div>
          </div>
          {h.handoverNotes && (
            <p className="mt-3 rounded-lg border border-border px-3 py-2 text-xs text-text-secondary">{h.handoverNotes}</p>
          )}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function FilterChips({ options, value, onChange }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
      {options.map((o) => (
        <button
          key={o.value || 'all'}
          type="button"
          onClick={() => onChange(o.value)}
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
            value === o.value ? 'bg-primary text-white' : 'bg-surface text-text-secondary ring-1 ring-border hover:text-text-primary'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Props for CommonPagination from the API's meta: { page, limit, total, totalPages }. */
function paginationProps(meta, page, pageSize, count, setPage, setPageSize) {
  const total = typeof meta?.total === 'number' ? meta.total : (page - 1) * pageSize + count
  return {
    page,
    pageSize,
    total,
    onPageChange: setPage,
    onPageSizeChange: (n) => {
      setPageSize(n)
      setPage(1)
    },
  }
}
