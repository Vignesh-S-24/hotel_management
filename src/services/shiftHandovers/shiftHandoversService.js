import { apiGet, apiGetParams, apiPost } from '../apiService'
import {
  SHIFT_HANDOVERS_ACKNOWLEDGE,
  SHIFT_HANDOVERS_BASE,
  SHIFT_HANDOVERS_BY_ID,
  SHIFT_HANDOVERS_HISTORY,
  SHIFT_HANDOVERS_LATEST,
} from '../endpoints'

export const getShiftHandovers = (params) => apiGetParams(SHIFT_HANDOVERS_BASE, params)
export const createShiftHandover = (data) => apiPost(SHIFT_HANDOVERS_BASE, data)
export const getShiftHandoverHistory = (params) => apiGetParams(SHIFT_HANDOVERS_HISTORY, params)
export const getLatestShiftHandover = (params) => apiGetParams(SHIFT_HANDOVERS_LATEST, params)
export const getShiftHandoverById = (id) => apiGet(SHIFT_HANDOVERS_BY_ID(id))
export const acknowledgeShiftHandover = (id, data) => apiPost(SHIFT_HANDOVERS_ACKNOWLEDGE(id), data)
