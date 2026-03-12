export interface Task {
  id: string
  user_id: string
  title: string
  description: string | null
  status: string
  priority: string
  due_date: string | null
  created_at: string
  updated_at: string
}

export interface CreateTaskPayload {
  title: string
  description?: string
  status?: string
  priority?: string
  due_date?: string
}

export interface UpdateTaskPayload {
  title?: string
  description?: string
  status?: string
  priority?: string
  due_date?: string
}

export interface TaskListQuery {
  page: number
  limit: number
  status?: string
  priority?: string
  search?: string
  sort_by: string
  sort_order: 'asc' | 'desc'
}
