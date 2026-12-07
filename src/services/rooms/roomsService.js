import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  ROOMS_ASSIGN_HOUSEKEEPING,
  ROOMS_BASE,
  ROOMS_BY_ID,
  ROOMS_HISTORY,
  ROOMS_STATUS,
} from '../endpoints'

export const createRoom = (data) => apiPost(ROOMS_BASE, data)
export const getRooms = (params) => apiGetParams(ROOMS_BASE, params)
export const getRoomById = (id) => apiGet(ROOMS_BY_ID(id))
export const updateRoom = (id, data) => apiPatch(ROOMS_BY_ID(id), data)
export const deleteRoom = (id) => apiDelete(ROOMS_BY_ID(id))
export const getRoomHistory = (id, params) => apiGetParams(ROOMS_HISTORY(id), params)
export const updateRoomStatus = (id, data) => apiPatch(ROOMS_STATUS(id), data)
export const assignRoomHousekeeping = (id, data) => apiPost(ROOMS_ASSIGN_HOUSEKEEPING(id), data)
