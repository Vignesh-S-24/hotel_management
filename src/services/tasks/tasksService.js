import { apiDelete, apiGet, apiGetParams, apiPatch, apiPost } from '../apiService'
import {
  TASKS_ASSIGN,
  TASKS_BASE,
  TASKS_BY_ID,
  TASKS_COMMENTS,
  TASKS_COMPLETE,
  TASKS_PROGRESS,
  TASKS_START,
  TASKS_SUBMIT_VERIFICATION,
  TASKS_VERIFY,
} from '../endpoints'

export const createTask = (data) => apiPost(TASKS_BASE, data)
export const getTasks = (params) => apiGetParams(TASKS_BASE, params)
export const getTaskById = (id) => apiGet(TASKS_BY_ID(id))
export const updateTask = (id, data) => apiPatch(TASKS_BY_ID(id), data)
export const deleteTask = (id) => apiDelete(TASKS_BY_ID(id))
export const assignTask = (id, data) => apiPost(TASKS_ASSIGN(id), data)
export const startTask = (id, data) => apiPost(TASKS_START(id), data)
export const updateTaskProgress = (id, data) => apiPatch(TASKS_PROGRESS(id), data)
export const completeTask = (id, data) => apiPost(TASKS_COMPLETE(id), data)
export const submitTaskVerification = (id, data) => apiPost(TASKS_SUBMIT_VERIFICATION(id), data)
export const verifyTask = (id, data) => apiPost(TASKS_VERIFY(id), data)
export const addTaskComment = (id, data) => apiPost(TASKS_COMMENTS(id), data)
