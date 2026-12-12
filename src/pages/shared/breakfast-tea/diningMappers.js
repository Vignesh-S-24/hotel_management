import { getId, refName } from '../../../utils/apiData'

export const MEAL_KEYS = ['breakfast', 'lunch', 'dinner']

const toNum = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '')


export const mapDiningRecord = (r) => {
  const by = r.recordedBy && typeof r.recordedBy === 'object' ? r.recordedBy : null
  return {
    ...r,
    id: getId(r),
    date: (r.serviceDate || '').slice(0, 10),
    mealKey: String(r.mealType || '').toLowerCase(),
    mealType: titleCase(r.mealType),
    customersServed: toNum(r.guestCount),
    roomGuestsCount: r.roomGuestsCount ?? null,
    walkInCount: r.walkInCount ?? null,
    remarks: r.notes || '',
    recordedBy: by ? refName(by) : '—',
    recordedByEmployeeId: by?.employeeId || '',
  }
}


export const mapDiningList = (res) => {
  const rows = Array.isArray(res?.data) ? res.data : []
  const meta = res?.meta || {}
  return {
    rows: rows.map(mapDiningRecord),
    total: toNum(meta.total ?? rows.length),
    totalPages: toNum(meta.totalPages || 1),
  }
}

const emptyMeal = () => ({ guests: 0, roomGuests: 0, walkIns: 0, entries: 0 })


export const mapDailySummary = (res) => {
  const d = res?.data || {}
  const byMeal = d.byMeal || {}
  const records = Array.isArray(d.records) ? d.records : []

  const meals = Object.fromEntries(MEAL_KEYS.map((k) => [k, { ...emptyMeal(), guests: toNum(byMeal[k]) }]))
  records.forEach((r) => {
    const m = meals[String(r.mealType || '').toLowerCase()]
    if (!m) return
    m.roomGuests += toNum(r.roomGuestsCount)
    m.walkIns += toNum(r.walkInCount)
    m.entries += 1
  })

  return {
    date: d.date || '',
    totalGuests: toNum(d.totalGuests ?? MEAL_KEYS.reduce((s, k) => s + meals[k].guests, 0)),
    meals,
    records: records.map(mapDiningRecord),
  }
}

export const mapMonthlySummary = (res) => {
  const d = res?.data || {}
  const breakdown = Array.isArray(d.breakdown) ? d.breakdown : []

  const meals = Object.fromEntries(
    MEAL_KEYS.map((k) => [k, { guests: 0, roomGuests: 0, walkIns: 0, daysRecorded: 0, averageGuests: 0 }]),
  )
  breakdown.forEach((b) => {
    const key = String(b._id || b.mealType || '').toLowerCase()
    if (!meals[key]) return
    meals[key] = {
      guests: toNum(b.totalGuests),
      roomGuests: toNum(b.totalRoomGuests),
      walkIns: toNum(b.totalWalkIns),
      daysRecorded: toNum(b.daysRecorded),
      averageGuests: Math.round(toNum(b.averageGuests) * 10) / 10,
    }
  })

  return {
    year: d.year,
    month: d.month,
    totalGuests: toNum(d.grandTotalGuests ?? MEAL_KEYS.reduce((s, k) => s + meals[k].guests, 0)),
    totalRoomGuests: MEAL_KEYS.reduce((s, k) => s + meals[k].roomGuests, 0),
    totalWalkIns: MEAL_KEYS.reduce((s, k) => s + meals[k].walkIns, 0),
    meals,
  }
}
