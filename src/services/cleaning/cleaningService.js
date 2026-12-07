import { apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  CLEANING_BY_ID,
  CLEANING_CHECKLIST,
  CLEANING_COMPLETE,
  CLEANING_HISTORY,
  CLEANING_PAUSE,
  CLEANING_RESUME,
  CLEANING_START,
} from '../endpoints'

export const startCleaning = (data) => apiPost(CLEANING_START, data)
export const pauseCleaning = (id, data) => apiPost(CLEANING_PAUSE(id), data)
export const resumeCleaning = (id, data) => apiPost(CLEANING_RESUME(id), data)
export const updateCleaningChecklist = (id, data) => apiPatch(CLEANING_CHECKLIST(id), data)
export const completeCleaning = (id, data) => apiPost(CLEANING_COMPLETE(id), data)
export const getCleaningHistory = (params) => apiGetParams(CLEANING_HISTORY, params)
export const getCleaningById = (id) => apiGet(CLEANING_BY_ID(id))
