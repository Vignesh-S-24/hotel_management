// Helpers for unwrapping API responses.
// axiosInstance resolves to the response body, typically shaped as
// { data: <payload>, meta: { total, page, limit } } where <payload> is either
// an array or an object wrapping the array under a resource key.

/** Returns the array inside a list response, checking `data[key]`, `data`, then the response itself. */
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

/** Returns the single record inside a detail response. */
export const extractItem = (res, ...keys) => {
  if (!res) return null
  for (const key of keys) {
    if (res?.data?.[key] && typeof res.data[key] === 'object') return res.data[key]
  }
  return res?.data ?? res
}

/** Total record count for server-side pagination. */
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
