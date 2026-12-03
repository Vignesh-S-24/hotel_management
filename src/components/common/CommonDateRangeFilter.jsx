import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'previousWeek', label: 'Previous Week' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'previousMonth', label: 'Previous Month' },
  { id: 'thisQuarter', label: 'This Quarter' },
  { id: 'previousQuarter', label: 'Previous Quarter' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'previousYear', label: 'Previous Year' },
  { id: 'custom', label: 'Custom' },
]

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseIsoDate(str) {
  if (!str) return null
  const [y, m, d] = str.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

export function getPresetRange(presetId) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  switch (presetId) {
    case 'today':
      return { start: toIsoDate(today), end: toIsoDate(today) }
    case 'yesterday': {
      const y = new Date(today)
      y.setDate(y.getDate() - 1)
      return { start: toIsoDate(y), end: toIsoDate(y) }
    }
    case 'thisWeek': {
      const start = new Date(today)
      const day = start.getDay()
      const diff = day === 0 ? -6 : 1 - day
      start.setDate(start.getDate() + diff)
      const end = new Date(start)
      end.setDate(end.getDate() + 6)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'previousWeek': {
      const start = new Date(today)
      const day = start.getDay()
      const diff = day === 0 ? -13 : -6 - day
      start.setDate(start.getDate() + diff)
      const end = new Date(start)
      end.setDate(end.getDate() + 6)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'thisMonth': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1)
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'previousMonth': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const end = new Date(today.getFullYear(), today.getMonth(), 0)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'thisQuarter': {
      const q = Math.floor(today.getMonth() / 3)
      const start = new Date(today.getFullYear(), q * 3, 1)
      const end = new Date(today.getFullYear(), q * 3 + 3, 0)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'previousQuarter': {
      const q = Math.floor(today.getMonth() / 3) - 1
      const year = q < 0 ? today.getFullYear() - 1 : today.getFullYear()
      const adjQ = q < 0 ? 3 : q
      const start = new Date(year, adjQ * 3, 1)
      const end = new Date(year, adjQ * 3 + 3, 0)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'thisYear': {
      const start = new Date(today.getFullYear(), 0, 1)
      const end = new Date(today.getFullYear(), 11, 31)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    case 'previousYear': {
      const start = new Date(today.getFullYear() - 1, 0, 1)
      const end = new Date(today.getFullYear() - 1, 11, 31)
      return { start: toIsoDate(start), end: toIsoDate(end) }
    }
    default:
      return { start: toIsoDate(today), end: toIsoDate(today) }
  }
}

function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrev = new Date(year, month, 0).getDate()

  const cells = []
  for (let i = firstDay - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, daysInPrev - i)
    cells.push({ date: d, iso: toIsoDate(d), inMonth: false })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month, d)
    cells.push({ date: dt, iso: toIsoDate(dt), inMonth: true })
  }
  const remaining = 42 - cells.length
  for (let d = 1; d <= remaining; d++) {
    const dt = new Date(year, month + 1, d)
    cells.push({ date: dt, iso: toIsoDate(dt), inMonth: false })
  }
  return cells
}

export default function CommonDateRangeFilter({
  value = { preset: 'thisWeek', ...getPresetRange('thisWeek') },
  onChange,
  align = 'right',
}) {
  const [open, setOpen] = useState(false)
  const [openUpward, setOpenUpward] = useState(false)
  const [draftPreset, setDraftPreset] = useState(value.preset || 'thisWeek')
  const [draftStart, setDraftStart] = useState(value.start)
  const [draftEnd, setDraftEnd] = useState(value.end)
  const [selectingEnd, setSelectingEnd] = useState(false)

  const initialDate = parseIsoDate(value.start) || new Date()
  const [viewYear, setViewYear] = useState(initialDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth())

  const containerRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const handleOpen = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      setOpenUpward(spaceBelow < 340 && spaceAbove > spaceBelow)
    }
    setDraftPreset(value.preset || 'thisWeek')
    setDraftStart(value.start)
    setDraftEnd(value.end)
    setSelectingEnd(false)
    const d = parseIsoDate(value.start) || new Date()
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
    setOpen((prev) => !prev)
  }

  const handlePresetClick = (presetId) => {
    setDraftPreset(presetId)
    if (presetId !== 'custom') {
      const range = getPresetRange(presetId)
      setDraftStart(range.start)
      setDraftEnd(range.end)
      setSelectingEnd(false)
      const d = parseIsoDate(range.start)
      if (d) {
        setViewYear(d.getFullYear())
        setViewMonth(d.getMonth())
      }
    }
  }

  const handleDayClick = (iso) => {
    setDraftPreset('custom')
    if (!selectingEnd) {
      setDraftStart(iso)
      setDraftEnd(iso)
      setSelectingEnd(true)
    } else {
      if (iso < draftStart) {
        setDraftEnd(draftStart)
        setDraftStart(iso)
      } else {
        setDraftEnd(iso)
      }
      setSelectingEnd(false)
    }
  }

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const handleApply = () => {
    onChange?.({
      preset: draftPreset,
      start: draftStart,
      end: draftEnd,
    })
    setOpen(false)
  }

  const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1
  const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear

  const leftGrid = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const rightGrid = useMemo(() => buildMonthGrid(nextMonthYear, nextMonth), [nextMonthYear, nextMonth])

  const activeLabel =
    value.preset === 'custom'
      ? `${value.start} - ${value.end}`
      : PRESETS.find((p) => p.id === value.preset)?.label || 'This Week'

  const years = useMemo(() => {
    const cur = new Date().getFullYear()
    return Array.from({ length: 11 }, (_, i) => cur - 5 + i)
  }, [])

  const renderMonth = (title, cells) => (
    <div className="w-[188px]">
      <div className="text-[11px] font-bold text-text-primary mb-1.5">{title}</div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-[10px] font-medium text-text-secondary py-0.5">
            {w}
          </div>
        ))}
        {cells.map((cell) => {
          const isStart = cell.iso === draftStart
          const isEnd = cell.iso === draftEnd
          const inRange = draftStart && draftEnd && cell.iso > draftStart && cell.iso < draftEnd

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => handleDayClick(cell.iso)}
              className={`h-6 text-[11px] font-medium rounded transition-colors ${
                isStart || isEnd
                  ? 'bg-blue-600 text-white font-semibold'
                  : inRange
                    ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 rounded-none'
                    : cell.inMonth
                      ? 'text-text-primary hover:bg-surface-muted'
                      : 'text-text-secondary/40 hover:bg-surface-muted/50'
              }`}
            >
              {cell.date.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface-muted/60 hover:bg-surface-muted text-xs font-medium text-text-primary transition-colors cursor-pointer"
      >
        <Calendar className="w-3.5 h-3.5 text-text-secondary" />
        <span>{activeLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 text-text-secondary" />
      </button>

      {open && (
        <div
          className={`absolute z-50 rounded-2xl border border-border bg-surface shadow-xl overflow-hidden flex flex-col sm:flex-row ${
            openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {/* Left Presets */}
          <div className="w-full sm:w-36 border-b sm:border-b-0 sm:border-r border-border p-1.5 flex sm:flex-col gap-0.5 overflow-x-auto sm:overflow-visible">
            {PRESETS.map((p) => {
              const active = draftPreset === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetClick(p.id)}
                  className={`text-left px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-text-primary hover:bg-surface-muted'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>

          {/* Right Calendar Panel */}
          <div className="p-3 flex flex-col gap-2.5">
            {/* Top Date Inputs */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border bg-surface-muted/40">
                <Calendar className="w-3 h-3 text-text-secondary shrink-0" />
                <input
                  type="date"
                  value={draftStart}
                  onChange={(e) => {
                    setDraftPreset('custom')
                    setDraftStart(e.target.value)
                  }}
                  aria-label="Start date"
                  className="bg-transparent text-[11px] text-text-primary focus:outline-none w-full"
                />
              </div>
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border bg-surface-muted/40">
                <Calendar className="w-3 h-3 text-text-secondary shrink-0" />
                <input
                  type="date"
                  value={draftEnd}
                  onChange={(e) => {
                    setDraftPreset('custom')
                    setDraftEnd(e.target.value)
                  }}
                  aria-label="End date"
                  className="bg-transparent text-[11px] text-text-primary focus:outline-none w-full"
                />
              </div>
            </div>

            {/* Month / Year Controls */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1 rounded-md bg-surface-muted/60 hover:bg-surface-muted text-text-primary transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-1.5">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="Select month"
                  className="bg-transparent text-[11px] font-semibold text-text-primary focus:outline-none cursor-pointer"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx} className="bg-surface text-text-primary">
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="Select year"
                  className="bg-transparent text-[11px] font-semibold text-text-primary focus:outline-none cursor-pointer"
                >
                  {years.map((y) => (
                    <option key={y} value={y} className="bg-surface text-text-primary">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1 rounded-md bg-surface-muted/60 hover:bg-surface-muted text-text-primary transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Dual Calendar Grids */}
            <div className="flex flex-col sm:flex-row gap-3">
              {renderMonth(`${SHORT_MONTHS[viewMonth]} ${viewYear}`, leftGrid)}
              {renderMonth(`${SHORT_MONTHS[nextMonth]} ${nextMonthYear}`, rightGrid)}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
              <span className="text-[11px] text-text-secondary tabular-nums">
                {draftStart} - {draftEnd}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-2.5 py-1 rounded-md border border-border text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-surface-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition-colors"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
