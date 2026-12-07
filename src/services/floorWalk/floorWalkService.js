import { apiGet, apiGetParams, apiPost } from '../apiService'
import { FLOOR_WALK_BASE, FLOOR_WALK_BY_ID } from '../endpoints'

export const createFloorWalk = (data) => apiPost(FLOOR_WALK_BASE, data)
export const getFloorWalks = (params) => apiGetParams(FLOOR_WALK_BASE, params)
export const getFloorWalkById = (id) => apiGet(FLOOR_WALK_BY_ID(id))
