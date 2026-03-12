import { apiRequest } from '@/api/http'
import type { PaginationMeta } from '@/types/api'
import type { CreateTaskPayload, Task, TaskListQuery, UpdateTaskPayload } from '@/types/task'

export interface TaskListResponse {
  data: Task[]
  meta: PaginationMeta
}

export async function listTasks(query: TaskListQuery): Promise<TaskListResponse> {
  const response = await apiRequest<Task[]>('/tasks', {
    query: { ...query },
  })

  return {
    data: (response.data ?? []) as Task[],
    meta: response.meta ?? {
      page: query.page,
      limit: query.limit,
      total: 0,
    },
  }
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  const response = await apiRequest<Task>('/tasks', {
    method: 'POST',
    body: payload,
  })
  return response.data as Task
}

export async function getTask(id: string): Promise<Task> {
  const response = await apiRequest<Task>(`/tasks/${id}`)
  return response.data as Task
}

export async function updateTask(id: string, payload: UpdateTaskPayload): Promise<Task> {
  const response = await apiRequest<Task>(`/tasks/${id}`, {
    method: 'PATCH',
    body: payload,
  })
  return response.data as Task
}

export async function deleteTask(id: string): Promise<void> {
  await apiRequest<void>(`/tasks/${id}`, {
    method: 'DELETE',
  })
}
