import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Bath,
  BedDouble,
  Check,
  ClipboardCheck,
  DoorOpen,
  ListChecks,
  Lock,
  MessageSquarePlus,
  Package,
  Pause,
  Play,
  Send,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useRooms } from '../../hooks/rooms/useRoomsHooks'
import {
  useCleaningHistory,
  useCleaningSession,
  useCompleteCleaning,
  usePauseCleaning,
  useResumeCleaning,
  useStartCleaning,
  useUpdateCleaningChecklist,
} from '../../hooks/cleaning/useCleaningHooks'
import { useCreateMaintenance } from '../../hooks/maintenance/useMaintenanceHooks'
import { ROOM_STATUS, ROOM_STATUS_LABELS } from '../../utils/constants'
import CommonButton from '../../components/common/CommonButton'
import CommonBadge from '../../components/common/CommonBadge'
import CommonInput from '../../components/common/CommonInput'
import CommonSelect from '../../components/common/CommonSelect'
import CleaningHistory from './CleaningHistory'
import ReportMaintenanceModal from './modals/ReportMaintenanceModal'
import {
  CHECKLIST_SECTIONS,
  CLEANING_TYPE_OPTIONS,
  TEMPLATE_BY_CODE,
  TEMPLATE_ITEMS,
  cleaningTypeLabel,
  formatDuration,
  readHistoryList,
  sessionId as getSessionId,
} from './cleaningUtils'

const SECTION_ICONS = {
  bedroom: BedDouble,
  bathroom: Bath,
  amenities: Package,
  general: ClipboardCheck,
  other: ListChecks,
}

const CLEANABLE_STATUSES = [
  ROOM_STATUS.CLEANING_REQUIRED,
  ROOM_STATUS.CLEANING_ASSIGNED,
  ROOM_STATUS.CLEANING_IN_PROGRESS,
  ROOM_STATUS.RE_CLEANING_REQUIRED,
]

const sessionKey = (roomId) => `tr.session.${roomId}`
const timerKey = (sid) => `tr.cleaning.timer.${sid}`
const readTimer = (sid) => {
  try {
    return JSON.parse(localStorage.getItem(timerKey(sid))) || null
  } catch {
    return null
  }
}

export default function CleaningTimerChecklist() {
  const { user } = useAuth()
  const createMaintenanceMutation = useCreateMaintenance()

  const { data: roomsRes } = useRooms()
  const rooms = useMemo(() => {
    const raw = Array.isArray(roomsRes?.data?.rooms)
      ? roomsRes.data.rooms
      : Array.isArray(roomsRes?.data)
        ? roomsRes.data
        : Array.isArray(roomsRes)
          ? roomsRes
          : []
    const list = raw.map((r) => ({
      ...r,
      id: r._id || r.id,
      number: r.roomNumber || r.number,
      type: r.roomType || r.type,
      assignedHkId: r.assignedHousekeeper?._id || r.assignedHousekeeper || r.assignedHkId || null,
    }))
    const rank = (r) =>
      (r.assignedHkId && r.assignedHkId === user?.staffId ? 0 : 2) + (CLEANABLE_STATUSES.includes(r.status) ? 0 : 1)
    return list.sort((a, b) => rank(a) - rank(b) || String(a.number).localeCompare(String(b.number), undefined, { numeric: true }))
  }, [roomsRes, user?.staffId])

  // ?room=<id> (e.g. from the dashboard) preselects that room.
  const [searchParams] = useSearchParams()
  const [selectedRoomId, setSelectedRoomId] = useState(() => searchParams.get('room'))
  useEffect(() => {
    if (rooms[0]?.id && !rooms.some((r) => r.id === selectedRoomId)) setSelectedRoomId(rooms[0].id)
  }, [selectedRoomId, rooms])
  const activeRoom = rooms.find((r) => r.id === selectedRoomId)

  const { data: roomHistoryRes } = useCleaningHistory(
    { roomId: selectedRoomId, limit: 5 },
    { enabled: Boolean(selectedRoomId) },
  )
  const openRoomSession = useMemo(
    () => readHistoryList(roomHistoryRes).find((s) => s.status && s.status !== 'completed'),
    [roomHistoryRes],
  )

  const [cleaningSessionId, setCleaningSessionId] = useState(null)
  useEffect(() => {
    if (!selectedRoomId) {
      setCleaningSessionId(null)
      return
    }
    const stored = localStorage.getItem(sessionKey(selectedRoomId))
    setCleaningSessionId(stored || getSessionId(openRoomSession))
  }, [selectedRoomId, openRoomSession])

  const { data: sessionRes, isError: sessionError } = useCleaningSession(cleaningSessionId)
  const session = sessionRes?.data || null

  const clearSession = (roomId, sid) => {
    if (roomId) localStorage.removeItem(sessionKey(roomId))
    if (sid) localStorage.removeItem(timerKey(sid))
    setCleaningSessionId(null)
  }

  // A stored session that is finished or gone should not stick around.
  useEffect(() => {
    if (cleaningSessionId && (sessionError || session?.status === 'completed')) {
      clearSession(selectedRoomId, cleaningSessionId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionError, session?.status])

  // ---------- Timer ----------
  const [timerRec, setTimerRec] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setTimerRec(cleaningSessionId ? readTimer(cleaningSessionId) : null)
  }, [cleaningSessionId])

  const saveTimer = (sid, rec) => {
    localStorage.setItem(timerKey(sid), JSON.stringify(rec))
    setTimerRec(rec)
  }

  const effectiveTimer =
    timerRec ??
    (session?.startedAt
      ? { accumulated: 0, runningSince: session.status === 'paused' ? null : Date.parse(session.startedAt) }
      : null)
  const timerRunning = Boolean(cleaningSessionId && effectiveTimer?.runningSince)
  const elapsedSeconds = effectiveTimer
    ? effectiveTimer.accumulated + (timerRunning ? Math.max(0, (now - effectiveTimer.runningSince) / 1000) : 0)
    : 0

  useEffect(() => {
    if (!timerRunning) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timerRunning])

  const startMutation = useStartCleaning()
  const pauseMutation = usePauseCleaning()
  const resumeMutation = useResumeCleaning()
  const checklistMutation = useUpdateCleaningChecklist()
  const completeMutation = useCompleteCleaning()
  const timerBusy = startMutation.isPending || pauseMutation.isPending || resumeMutation.isPending

  const [cleaningType, setCleaningType] = useState('')
  const [edits, setEdits] = useState({})
  const [openNote, setOpenNote] = useState(null)
  const [remarks, setRemarks] = useState('')
  const [submittedRoom, setSubmittedRoom] = useState(null)
  const [showMaintModal, setShowMaintModal] = useState(false)

  useEffect(() => {
    setEdits({})
    setOpenNote(null)
  }, [cleaningSessionId])

  useEffect(() => {
    setCleaningType('')
    setRemarks('')
    setSubmittedRoom(null)
  }, [selectedRoomId])

  const typeOptions = useMemo(() => {
    const roomType = activeRoom?.cleaningType
    const known = CLEANING_TYPE_OPTIONS.some((o) => o.value === roomType)
    return roomType && !known
      ? [{ value: roomType, label: cleaningTypeLabel(roomType) }, ...CLEANING_TYPE_OPTIONS]
      : CLEANING_TYPE_OPTIONS
  }, [activeRoom?.cleaningType])
  const chosenType = cleaningType || activeRoom?.cleaningType || CLEANING_TYPE_OPTIONS[0].value
  const sessionType = session?.cleaningType || (cleaningSessionId ? chosenType : null)

  // ---------- Checklist (server items when a session exists, else the template) ----------
  const checklist = useMemo(() => {
    const serverItems = session?.checklist?.items
    const base = serverItems?.length
      ? serverItems.map((it) => {
          const local = TEMPLATE_BY_CODE[it.code]
          return {
            code: it.code,
            label: it.label || local?.label || it.code,
            section: local?.section || 'other',
            required: Boolean(it.required ?? it.mandatory ?? it.isMandatory ?? local?.required),
            completed: Boolean(it.completed),
            notes: it.notes || '',
          }
        })
      : TEMPLATE_ITEMS.map((i) => ({ ...i, completed: false, notes: '' }))
    return base.map((it) => ({ ...it, ...edits[it.code] }))
  }, [session, edits])

  const sections = useMemo(() => {
    const defs = [...CHECKLIST_SECTIONS, { key: 'other', title: 'Other tasks' }]
    return defs
      .map((d) => ({ ...d, items: checklist.filter((i) => i.section === d.key) }))
      .filter((d) => d.items.length > 0)
  }, [checklist])

  const totalCount = checklist.length
  const completedCount = checklist.filter((i) => i.completed).length
  const progressPercent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0
  const requiredLeft = checklist.filter((i) => i.required && !i.completed).length
  const hasSession = Boolean(cleaningSessionId)
  const locked = !hasSession

  // ---------- Actions ----------
  const patchItems = (changes) => {
    // changes: [{ code, completed, notes }]
    const previous = Object.fromEntries(changes.map((c) => [c.code, edits[c.code]]))
    setEdits((prev) => {
      const next = { ...prev }
      changes.forEach((c) => {
        next[c.code] = { ...next[c.code], completed: c.completed, notes: c.notes }
      })
      return next
    })
    checklistMutation.mutate(
      {
        id: cleaningSessionId,
        data: { items: changes.map(({ code, completed, notes }) => ({ code, completed, ...(notes ? { notes } : {}) })) },
      },
      {
        onError: () =>
          setEdits((prev) => {
            const next = { ...prev }
            Object.entries(previous).forEach(([code, val]) => {
              if (val === undefined) delete next[code]
              else next[code] = val
            })
            return next
          }),
      },
    )
  }

  const toggleItem = (item) => {
    if (locked) return
    patchItems([{ code: item.code, completed: !item.completed, notes: item.notes }])
  }

  const toggleSection = (items) => {
    if (locked) return
    const markDone = items.some((i) => !i.completed)
    patchItems(items.map((i) => ({ code: i.code, completed: markDone, notes: i.notes })))
  }

  const toggleAll = () => {
    if (locked) return
    const markDone = completedCount < totalCount
    patchItems(checklist.map((i) => ({ code: i.code, completed: markDone, notes: i.notes })))
  }

  const saveNote = (item, value) => {
    const notes = value.trim()
    if (notes === (item.notes || '')) return
    patchItems([{ code: item.code, completed: item.completed, notes }])
  }

  const handleStart = async () => {
    if (!selectedRoomId) return
    try {
      const res = await startMutation.mutateAsync({
        roomId: selectedRoomId,
        cleaningType: chosenType,
        checklistItems: TEMPLATE_ITEMS.map(({ code, label }) => ({ code, label })),
      })
      const sid = getSessionId(res?.data) || getSessionId(res)
      if (sid) {
        localStorage.setItem(sessionKey(selectedRoomId), sid)
        saveTimer(sid, { accumulated: 0, runningSince: Date.now() })
        setCleaningSessionId(sid)
        setNow(Date.now())
        setSubmittedRoom(null)
      }
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handlePause = async () => {
    try {
      await pauseMutation.mutateAsync({ id: cleaningSessionId })
      saveTimer(cleaningSessionId, { accumulated: elapsedSeconds, runningSince: null })
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleResume = async () => {
    try {
      await resumeMutation.mutateAsync({ id: cleaningSessionId })
      saveTimer(cleaningSessionId, { accumulated: elapsedSeconds, runningSince: Date.now() })
      setNow(Date.now())
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const handleComplete = async () => {
    if (!hasSession) {
      toast.info('Start cleaning first')
      return
    }
    if (requiredLeft > 0) {
      toast.error(`Finish ${requiredLeft} required task${requiredLeft > 1 ? 's' : ''} before submitting`)
      return
    }
    try {
      await completeMutation.mutateAsync({
        id: cleaningSessionId,
        data: {
          notes: remarks.trim() || `Cleaned in ${formatDuration(elapsedSeconds)}.`,
          checklistItems: checklist.map(({ code, completed, notes }) => ({
            code,
            completed,
            ...(notes ? { notes } : {}),
          })),
        },
      })
      clearSession(selectedRoomId, cleaningSessionId)
      setTimerRec(null)
      setRemarks('')
      setSubmittedRoom(activeRoom?.number ?? '')
    } catch {
      /* error toast handled globally by axiosInstance */
    }
  }

  const onSubmitMaint = async (data) => {
    try {
      await createMaintenanceMutation.mutateAsync({
        roomId: activeRoom?._id || activeRoom?.id,
        category: data.category?.toLowerCase(),
        title: data.title,
        description: data.description,
        priority: data.priority?.toLowerCase(),
      })
      return true
    } catch {
      /* error toast handled globally by axiosInstance */
      return false
    }
  }

  // ---------- Derived UI ----------
  const status = !hasSession
    ? { label: 'Not started', tone: 'neutral' }
    : timerRunning
      ? { label: 'Cleaning in progress', tone: 'success' }
      : { label: 'Paused', tone: 'warning' }

  const readyToSubmit = hasSession && requiredLeft === 0
  const steps = [
    { label: 'Start', done: hasSession },
    { label: 'Checklist', done: hasSession && requiredLeft === 0 },
    { label: 'Submit', done: false },
  ]
  const currentStep = steps.findIndex((s) => !s.done)

  const roomOptions = rooms.map((r) => ({
    value: r.id,
    label: `Room ${r.number} · ${r.type || '—'} — ${ROOM_STATUS_LABELS[r.status] || r.status || ''}`,
  }))

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary sm:text-2xl">Room Cleaning</h1>
          <p className="text-sm text-text-secondary">
            Start cleaning, tick each task as you finish it, then submit the room for inspection.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <CommonSelect
            label="Which room are you cleaning?"
            value={selectedRoomId || ''}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            placeholder={roomOptions.length ? undefined : 'No rooms available'}
            options={roomOptions}
          />
        </div>
      </div>

      {/* Timer hero */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#1B2A56] via-[#203469] to-[#13204A] text-white shadow-lg">
        <div className="grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-0.5 text-sm font-semibold">
                <DoorOpen className="h-4 w-4 text-[#E3BE6A]" aria-hidden />
                {activeRoom ? `Room ${activeRoom.number}` : 'No room selected'}
              </span>
              {activeRoom?.type && <span className="text-sm text-blue-100/80">{activeRoom.type}</span>}
              {activeRoom?.floor !== undefined && activeRoom?.floor !== null && (
                <span className="text-sm text-blue-100/60">· Floor {activeRoom.floor}</span>
              )}
              <CommonBadge tone={status.tone} dot>
                {status.label}
              </CommonBadge>
            </div>

            {submittedRoom !== null && !hasSession ? (
              <div className="flex items-start gap-3 rounded-xl bg-emerald-400/15 p-3 ring-1 ring-emerald-300/30">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#13204A]">
                  <Check className="h-5 w-5" strokeWidth={3} aria-hidden />
                </span>
                <div>
                  <p className="font-semibold">Room {submittedRoom} submitted for inspection</p>
                  <p className="text-sm text-blue-100/80">Pick your next room from the list above.</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-blue-100/70">
                  <Timer className="h-3 w-3" aria-hidden /> Time spent
                </div>
                <div className="font-mono text-3xl font-bold leading-tight tabular-nums tracking-tight sm:text-4xl">
                  {formatDuration(elapsedSeconds)}
                </div>
              </div>
            )}

            {/* Cleaning type: chosen before start, fixed after */}
            {hasSession ? (
              sessionType && (
                <p className="flex items-center gap-1.5 text-sm text-blue-100/80">
                  <Sparkles className="h-4 w-4 text-[#E3BE6A]" aria-hidden />
                  {cleaningTypeLabel(sessionType)}
                </p>
              )
            ) : (
              <div>
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-blue-100/70">Cleaning type</p>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Cleaning type">
                  {typeOptions.map((opt) => {
                    const selected = opt.value === chosenType
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setCleaningType(opt.value)}
                        className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                          selected
                            ? 'bg-white text-[#1B2A56]'
                            : 'bg-white/10 text-blue-50 hover:bg-white/20'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {!hasSession ? (
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={!selectedRoomId || timerBusy}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E3BE6A] px-4 text-sm font-semibold text-[#1B2A56] shadow-md transition hover:bg-[#EDCB7F] disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden />
                  {startMutation.isPending ? 'Starting…' : 'Start cleaning'}
                </button>
              ) : timerRunning ? (
                <button
                  type="button"
                  onClick={handlePause}
                  disabled={timerBusy}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-[#1B2A56] shadow-md transition hover:bg-blue-50 disabled:opacity-50"
                >
                  <Pause className="h-4 w-4 fill-current" aria-hidden />
                  {pauseMutation.isPending ? 'Pausing…' : 'Pause'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResume}
                  disabled={timerBusy}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E3BE6A] px-4 text-sm font-semibold text-[#1B2A56] shadow-md transition hover:bg-[#EDCB7F] disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden />
                  {resumeMutation.isPending ? 'Resuming…' : 'Resume cleaning'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowMaintModal(true)}
                disabled={!activeRoom}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/25 px-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:opacity-50"
              >
                <Wrench className="h-4 w-4" aria-hidden />
                Report a problem
              </button>
            </div>
          </div>

          {/* Progress ring */}
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 md:min-w-[200px]">
            <ProgressRing percent={progressPercent} />
            <div>
              <div className="text-sm font-semibold">
                {completedCount} of {totalCount} tasks done
              </div>
              <div className={`text-xs ${requiredLeft === 0 && hasSession ? 'text-emerald-300' : 'text-blue-100/80'}`}>
                {!hasSession
                  ? 'Start cleaning to begin'
                  : requiredLeft === 0
                    ? 'All required tasks done'
                    : `${requiredLeft} required left`}
              </div>
            </div>
          </div>
        </div>

        {/* Steps */}
        <ol className="grid grid-cols-3 border-t border-white/10 bg-black/10 text-xs">
          {steps.map((step, i) => {
            const active = i === currentStep
            return (
              <li
                key={step.label}
                className={`flex items-center justify-center gap-2 px-1 py-2 ${
                  step.done ? 'text-emerald-300' : active ? 'text-white' : 'text-blue-100/50'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    step.done ? 'bg-emerald-400 text-[#13204A]' : active ? 'bg-[#E3BE6A] text-[#1B2A56]' : 'bg-white/10'
                  }`}
                >
                  {step.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : i + 1}
                </span>
                <span className="font-medium">{step.label}</span>
              </li>
            )
          })}
        </ol>
      </section>

      {/* Checklist */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Cleaning checklist</h2>
            <p className="text-xs text-text-secondary">
              Tap a task to mark it done. Tasks marked <span className="font-semibold text-error">Required</span> must be
              finished. Use <MessageSquarePlus className="inline h-3.5 w-3.5 align-[-2px]" aria-label="note" /> to add a
              note.
            </p>
          </div>
          <CommonButton variant="secondary" size="sm" onClick={toggleAll} disabled={locked}>
            {completedCount < totalCount ? 'Mark all done' : 'Clear all'}
          </CommonButton>
        </div>

        {locked && (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-primary/30 bg-primary-soft px-4 py-3 text-sm text-primary">
            <Lock className="h-4 w-4 shrink-0" aria-hidden />
            <span>
              Press <span className="font-semibold">Start cleaning</span> above to unlock the checklist.
            </span>
          </div>
        )}

        <div className={`grid grid-cols-1 gap-3 md:grid-cols-2 ${locked ? 'opacity-60' : ''}`}>
          {sections.map(({ key, title, items }) => {
            const Icon = SECTION_ICONS[key] || ListChecks
            const done = items.filter((i) => i.completed).length
            const complete = done === items.length
            return (
              <div
                key={key}
                className={`rounded-xl border bg-surface shadow-card transition-colors ${
                  complete ? 'border-success/40' : 'border-border'
                }`}
              >
                <div className="flex items-center gap-2.5 border-b border-border px-3 py-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                      complete ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary'
                    }`}
                  >
                    {complete ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13px] font-semibold leading-tight text-text-primary">{title}</h3>
                    <div className="mt-0.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${complete ? 'bg-success' : 'bg-primary'}`}
                          style={{ width: `${(done / items.length) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium tabular-nums text-text-secondary">
                        {done}/{items.length}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSection(items)}
                    disabled={locked}
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary-soft disabled:pointer-events-none"
                  >
                    {complete ? 'Undo' : 'All done'}
                  </button>
                </div>

                <ul className="divide-y divide-border">
                  {items.map((item) => (
                    <ChecklistRow
                      key={item.code}
                      item={item}
                      locked={locked}
                      noteOpen={openNote === item.code}
                      onToggle={() => toggleItem(item)}
                      onToggleNote={() => setOpenNote((c) => (c === item.code ? null : item.code))}
                      onSaveNote={(v) => saveNote(item, v)}
                    />
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      {/* Completion notes (POST /cleaning/{id}/complete → notes) */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
        <CommonInput
          label="Notes for the inspector (optional)"
          multiline
          rows={3}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          disabled={locked}
          placeholder="e.g. Linen replaced, 50ml R2 used, room smells fresh…"
        />
      </section>

      {/* Sticky submit bar */}
      <div className="sticky bottom-0 z-20 -mx-2 border-t border-border bg-surface/95 px-4 py-3 shadow-[0_-6px_20px_-12px_rgba(15,23,42,0.35)] backdrop-blur sm:-mx-3 lg:-mx-3.5">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {!hasSession ? (
              <p className="flex items-center gap-1.5 text-sm font-medium text-text-secondary">
                <Lock className="h-4 w-4 shrink-0" aria-hidden /> Start cleaning to begin
              </p>
            ) : readyToSubmit ? (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> Ready to submit
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-sm font-medium text-text-primary">
                <AlertCircle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
                <span className="truncate">
                  {requiredLeft} required task{requiredLeft > 1 ? 's' : ''} left
                </span>
              </p>
            )}
            <div className="mt-1.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-muted">
              <div
                className={`h-full rounded-full transition-all duration-300 ${readyToSubmit ? 'bg-success' : 'bg-primary'}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <CommonButton
            size="lg"
            icon={Send}
            onClick={handleComplete}
            loading={completeMutation.isPending}
            disabled={!hasSession}
            className={`min-h-11 ${readyToSubmit ? '' : 'opacity-60'}`}
          >
            <span className="hidden sm:inline">Submit for inspection</span>
            <span className="sm:hidden">Submit</span>
          </CommonButton>
        </div>
      </div>

      <CleaningHistory roomId={selectedRoomId} roomNumber={activeRoom?.number} />

      <ReportMaintenanceModal
        open={showMaintModal}
        room={activeRoom}
        loading={createMaintenanceMutation.isPending}
        onClose={() => setShowMaintModal(false)}
        onSubmitMaint={onSubmitMaint}
      />
    </div>
  )
}

function ChecklistRow({ item, locked, noteOpen, onToggle, onToggleNote, onSaveNote }) {
  const [draft, setDraft] = useState(item.notes || '')
  useEffect(() => setDraft(item.notes || ''), [item.notes])

  return (
    <li>
      <div className={`flex min-h-[40px] items-center transition-colors ${item.completed ? 'bg-success-soft/50' : ''}`}>
        <button
          type="button"
          role="checkbox"
          aria-checked={item.completed}
          disabled={locked}
          onClick={onToggle}
          className="flex flex-1 items-center gap-2.5 py-1.5 pl-3 pr-1.5 text-left hover:bg-surface-muted/60 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
              item.completed ? 'border-success bg-success text-white' : 'border-border bg-surface'
            }`}
          >
            {item.completed && <Check className="h-3 w-3" strokeWidth={3} aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={`block text-[13px] ${item.completed ? 'text-text-secondary line-through' : 'font-medium text-text-primary'}`}
            >
              {item.label}
            </span>
            {item.notes && !noteOpen && (
              <span className="block truncate text-[11px] text-text-secondary">Note: {item.notes}</span>
            )}
          </span>
          {item.required && !item.completed && (
            <span className="rounded-full bg-error-soft px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-error">
              Required
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onToggleNote}
          disabled={locked}
          aria-label={`${item.notes ? 'Edit' : 'Add'} note for ${item.label}`}
          aria-expanded={noteOpen}
          className={`mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors disabled:opacity-40 ${
            item.notes || noteOpen ? 'text-primary' : 'text-text-secondary'
          } hover:bg-surface-muted`}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
      {noteOpen && (
        <div className="px-3 pb-2">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => onSaveNote(draft)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onSaveNote(draft)
                onToggleNote()
              }
            }}
            placeholder="Add a note for this task, e.g. towel stock low"
            className="field-control py-1.5 text-[13px]"
          />
        </div>
      )}
    </li>
  )
}

function ProgressRing({ percent }) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-14 w-14 shrink-0">
      <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={percent === 100 ? '#34D399' : '#E3BE6A'}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (percent / 100) * c}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">{percent}%</span>
    </div>
  )
}
