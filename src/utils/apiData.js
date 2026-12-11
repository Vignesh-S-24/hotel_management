
export const extractList = (res, ...keys) => {
  if (!res) return []
  for (const key of keys) {
    if (Array.isArray(res?.data?.[key])) return res.data[key]
    if (Array.isArray(res?.[key])) return res[key]
  }
  if (Array.isArray(res?.data?.items)) return res.data.items
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res)) return res
  return []
}

export const extractItem = (res, ...keys) => {
  if (!res) return null
  for (const key of keys) {
    if (res?.data?.[key] && typeof res.data[key] === 'object') return res.data[key]
  }
  return res?.data ?? res
}

export const extractTotal = (res, fallback = 0) =>
  res?.meta?.total ?? res?.data?.meta?.total ?? res?.data?.total ?? res?.total ?? fallback

/** Mongo-style id or plain id. */
export const getId = (obj) => (obj ? obj._id || obj.id : undefined)

/** Display name of a populated user/room reference, or the raw value. */
export const refName = (ref, fallback = '—') => {
  if (!ref) return fallback
  if (typeof ref === 'string') return ref
  return ref.name || ref.fullName || ref.roomNumber || ref.email || fallback
}
