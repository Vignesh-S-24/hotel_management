import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addTaskComment,
  assignTask,
  completeTask,
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  startTask,
  submitTaskVerification,
  updateTask,
  updateTaskProgress,
  verifyTask,
} from '../../services/tasks/tasksService'

export const useTasks = (params, options = {}) =>
  useQuery({
    queryKey: ['tasks', params],
    queryFn: () => getTasks(params),
    ...options,
  })

export const useTask = (id, options = {}) =>
  useQuery({
    queryKey: ['tasks', id],
    queryFn: () => getTaskById(id),
    enabled: Boolean(id),
    ...options,
  })

export const useCreateTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createTask,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useUpdateTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateTask(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useDeleteTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteTask,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useAssignTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => assignTask(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useStartTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => startTask(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useUpdateTaskProgress = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateTaskProgress(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useCompleteTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => completeTask(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useSubmitTaskVerification = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => submitTaskVerification(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useVerifyTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => verifyTask(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export const useAddTaskComment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => addTaskComment(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  })
}
