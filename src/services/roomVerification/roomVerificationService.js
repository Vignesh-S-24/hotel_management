import { apiGetParams, apiPost } from '../apiService'
import { ROOM_VERIFICATION_LIST, ROOM_VERIFICATION_VERIFY } from '../endpoints'

export const getRoomVerifications = (params) => apiGetParams(ROOM_VERIFICATION_LIST, params)
export const verifyRoom = (roomId, data) => apiPost(ROOM_VERIFICATION_VERIFY(roomId), data)
