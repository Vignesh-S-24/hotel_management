import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  ROOMS_ASSIGN_HOUSEKEEPING,
  ROOMS_BASE,
  ROOMS_BY_ID,
  ROOMS_HISTORY,
  ROOMS_STATUS,
  ROOM_TYPES_BASE,
  ROOM_TYPES_BY_ID,
} from '../endpoints'

export const createRoom = (data) => apiPost(ROOMS_BASE, data)
export const getRooms = (params) => apiGetParams(ROOMS_BASE, params)
export const getRoomById = (id) => apiGet(ROOMS_BY_ID(id))
export const updateRoom = (id, data) => apiPatch(ROOMS_BY_ID(id), data)
export const deleteRoom = (id) => apiDelete(ROOMS_BY_ID(id))
export const getRoomHistory = (id, params) => apiGetParams(ROOMS_HISTORY(id), params)
export const updateRoomStatus = (id, data) => apiPatch(ROOMS_STATUS(id), data)
export const assignRoomHousekeeping = (id, data) => apiPost(ROOMS_ASSIGN_HOUSEKEEPING(id), data)

export const getRoomTypes = (params) => apiGetParams(ROOM_TYPES_BASE, params)
export const createRoomType = (data) => apiPost(ROOM_TYPES_BASE, data)
export const getRoomTypeById = (id) => apiGet(ROOM_TYPES_BY_ID(id))
export const updateRoomType = (id, data) => apiPatch(ROOM_TYPES_BY_ID(id), data)
export const deleteRoomType = (id) => apiDelete(ROOM_TYPES_BY_ID(id))
