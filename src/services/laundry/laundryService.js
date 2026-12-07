import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  LAUNDRY_BASE,
  LAUNDRY_BY_ID,
  LAUNDRY_MARK_FRESH,
  LAUNDRY_RETURN,
  LAUNDRY_SEND,
} from '../endpoints'

export const createLaundryBatch = (data) => apiPost(LAUNDRY_BASE, data)
export const getLaundryBatches = (params) => apiGetParams(LAUNDRY_BASE, params)
export const getLaundryBatchById = (id) => apiGet(LAUNDRY_BY_ID(id))
export const updateLaundryBatch = (id, data) => apiPatch(LAUNDRY_BY_ID(id), data)
export const deleteLaundryBatch = (id) => apiDelete(LAUNDRY_BY_ID(id))
export const sendLaundryBatch = (id, data) => apiPost(LAUNDRY_SEND(id), data)
export const returnLaundryBatch = (id, data) => apiPost(LAUNDRY_RETURN(id), data)
export const markLaundryFresh = (id, data) => apiPost(LAUNDRY_MARK_FRESH(id), data)
