import { defineStore } from 'pinia'

import * as tasksApi from '@/api/tasks'
import type { PaginationMeta } from '@/types/api'
import type { CreateTaskPayload, Task, TaskListQuery, UpdateTaskPayload } from '@/types/task'

export interface TaskQueryState {
  page: number
  limit: number
  status: string
  priority: string
  search: string
  sort_by: string
  sort_order: 'asc' | 'desc'
}

function parseNumber(value: unknown, fallback: number, min = 1, max = Number.MAX_SAFE_INTEGER): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return fallback
  }
  return Math.min(Math.max(Math.trunc(parsed), min), max)
}

function parseString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function sanitizeSortOrder(value: unknown): 'asc' | 'desc' {
  return value === 'asc' ? 'asc' : 'desc'
}

function sanitizeSortBy(value: unknown): string {
  const candidate = typeof value === 'string' ? value : 'created_at'
  const allowed = ['created_at', 'updated_at', 'due_date', 'title', 'status', 'priority']
  return allowed.includes(candidate) ? candidate : 'created_at'
}

function createDefaultMeta(): PaginationMeta {
  return {
    page: 1,
    limit: 20,
    total: 0,
  }
}

function createDefaultQuery(): TaskQueryState {
  return {
    page: 1,
    limit: 20,
    status: '',
    priority: '',
    search: '',
    sort_by: 'created_at',
    sort_order: 'desc',
  }
}

export const useTasksStore = defineStore('tasks', {
  state: () => ({
    items: [] as Task[],
    meta: createDefaultMeta(),
    query: createDefaultQuery(),
    loading: false,
    error: '',
  }),

  actions: {
    applyRouteQuery(query: Record<string, unknown>) {
      this.query = {
        page: parseNumber(query.page, 1, 1),
        limit: parseNumber(query.limit, 20, 1, 100),
        status: parseString(query.status),
        priority: parseString(query.priority),
        search: parseString(query.search),
        sort_by: sanitizeSortBy(query.sort_by),
        sort_order: sanitizeSortOrder(query.sort_order),
      }
    },

    toRouteQuery() {
      return {
        page: String(this.query.page),
        limit: String(this.query.limit),
        status: this.query.status || undefined,
        priority: this.query.priority || undefined,
        search: this.query.search || undefined,
        sort_by: this.query.sort_by === 'created_at' ? undefined : this.query.sort_by,
        sort_order: this.query.sort_order === 'desc' ? undefined : this.query.sort_order,
      }
    },

    setPage(page: number) {
      this.query.page = page
    },

    setLimit(limit: number) {
      this.query.limit = limit
      this.query.page = 1
    },

    setFilters(filters: Partial<Pick<TaskQueryState, 'status' | 'priority' | 'search'>>) {
      this.query.status = filters.status ?? this.query.status
      this.query.priority = filters.priority ?? this.query.priority
      this.query.search = filters.search ?? this.query.search
      this.query.page = 1
    },

    setSorting(sortBy: string, sortOrder: 'asc' | 'desc') {
      this.query.sort_by = sanitizeSortBy(sortBy)
      this.query.sort_order = sanitizeSortOrder(sortOrder)
      this.query.page = 1
    },

    buildApiQuery(): TaskListQuery {
      return {
        page: this.query.page,
        limit: this.query.limit,
        status: this.query.status || undefined,
        priority: this.query.priority || undefined,
        search: this.query.search || undefined,
        sort_by: this.query.sort_by,
        sort_order: this.query.sort_order,
      }
    },

    async fetchTasks() {
      this.loading = true
      this.error = ''

      try {
        const response = await tasksApi.listTasks(this.buildApiQuery())
        this.items = response.data
        this.meta = response.meta
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Не удалось загрузить задачи.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async createTask(payload: CreateTaskPayload) {
      await tasksApi.createTask(payload)
      await this.fetchTasks()
    },

    async updateTask(id: string, payload: UpdateTaskPayload) {
      await tasksApi.updateTask(id, payload)
      await this.fetchTasks()
    },

    async deleteTask(id: string) {
      await tasksApi.deleteTask(id)
      const totalAfterDelete = Math.max(this.meta.total - 1, 0)
      const maxPage = Math.max(1, Math.ceil(totalAfterDelete / this.query.limit))
      if (this.query.page > maxPage) {
        this.query.page = maxPage
      }
      await this.fetchTasks()
    },

    reset() {
      this.items = []
      this.meta = createDefaultMeta()
      this.query = createDefaultQuery()
      this.loading = false
      this.error = ''
    },
  },
})
