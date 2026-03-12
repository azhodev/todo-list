<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiClientError } from '@/api/http'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BasePagination from '@/components/base/BasePagination.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseTable from '@/components/base/BaseTable.vue'
import AlertBanner from '@/components/common/AlertBanner.vue'
import LoaderSpinner from '@/components/common/LoaderSpinner.vue'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from '@/constants/task-options'
import { useTasksStore } from '@/stores/tasks'
import type { CreateTaskPayload, UpdateTaskPayload } from '@/types/task'

const router = useRouter()
const route = useRoute()
const tasksStore = useTasksStore()

const listError = ref('')
const modalError = ref('')
const modalLoading = ref(false)

const modalOpen = ref(false)
const modalMode = ref<'create' | 'edit'>('create')
const editingTaskId = ref<string | null>(null)

const taskForm = reactive({
  title: '',
  description: '',
  status: 'open',
  priority: 'normal',
  dueDate: '',
})

const taskFormErrors = reactive({
  title: '',
})

const filters = reactive({
  status: '',
  priority: '',
  search: '',
})

const limitModel = ref('20')

const statusFilterOptions = [
  { value: '', label: 'Все статусы' },
  ...TASK_STATUS_OPTIONS.map((value) => ({
    value,
    label: STATUS_LABELS[value] ?? value,
  })),
]

const priorityFilterOptions = [
  { value: '', label: 'Все приоритеты' },
  ...TASK_PRIORITY_OPTIONS.map((value) => ({
    value,
    label: PRIORITY_LABELS[value] ?? value,
  })),
]

const statusTaskOptions = TASK_STATUS_OPTIONS.map((value) => ({
  value,
  label: STATUS_LABELS[value] ?? value,
}))

const priorityTaskOptions = TASK_PRIORITY_OPTIONS.map((value) => ({
  value,
  label: PRIORITY_LABELS[value] ?? value,
}))

const limitOptions = [10, 20, 50, 100].map((limit) => ({ value: String(limit), label: `${limit}` }))

const sortState = computed(() => ({
  by: tasksStore.query.sort_by,
  order: tasksStore.query.sort_order,
}))

function mapTaskError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'VALIDATION_ERROR') {
      return 'Проверьте корректность полей задачи.'
    }
    if (error.code === 'FORBIDDEN') {
      return 'Недостаточно прав для выполнения действия.'
    }
    if (error.code === 'NOT_FOUND') {
      return 'Задача не найдена.'
    }
    return error.message
  }

  return 'Не удалось выполнить операцию с задачей.'
}

function formatDate(value: string | null): string {
  if (!value) {
    return '—'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function toInputDateTime(value: string | null): string {
  if (!value) {
    return ''
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const pad = (n: number) => String(n).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function toIsoDateTime(value: string): string | undefined {
  if (!value) {
    return undefined
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return undefined
  }

  return date.toISOString()
}

function updateRouteFromQuery() {
  void router.replace({ query: tasksStore.toRouteQuery() })
}

async function fetchTasks() {
  listError.value = ''
  try {
    await tasksStore.fetchTasks()
  } catch (error) {
    listError.value = mapTaskError(error)
  }
}

function applyRouteState(query: Record<string, unknown>) {
  tasksStore.applyRouteQuery(query)

  filters.status = tasksStore.query.status
  filters.priority = tasksStore.query.priority
  filters.search = tasksStore.query.search
  limitModel.value = String(tasksStore.query.limit)
}

watch(
  () => route.query,
  async (query) => {
    applyRouteState(query as Record<string, unknown>)
    await fetchTasks()
  },
  { immediate: true },
)

function validateTaskForm(): boolean {
  taskFormErrors.title = ''

  if (!taskForm.title.trim()) {
    taskFormErrors.title = 'Название обязательно.'
  }

  return !taskFormErrors.title
}

function resetTaskForm() {
  taskForm.title = ''
  taskForm.description = ''
  taskForm.status = 'open'
  taskForm.priority = 'normal'
  taskForm.dueDate = ''
  taskFormErrors.title = ''
  modalError.value = ''
}

function openCreateModal() {
  modalMode.value = 'create'
  editingTaskId.value = null
  resetTaskForm()
  modalOpen.value = true
}

function openEditModal(task: {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  due_date: string | null
}) {
  modalMode.value = 'edit'
  editingTaskId.value = task.id
  taskForm.title = task.title
  taskForm.description = task.description ?? ''
  taskForm.status = task.status
  taskForm.priority = task.priority
  taskForm.dueDate = toInputDateTime(task.due_date)
  taskFormErrors.title = ''
  modalError.value = ''
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
}

function getTaskPayload(): CreateTaskPayload | UpdateTaskPayload {
  return {
    title: taskForm.title.trim(),
    description: taskForm.description.trim() || undefined,
    status: taskForm.status,
    priority: taskForm.priority,
    due_date: toIsoDateTime(taskForm.dueDate),
  }
}

async function submitTask() {
  modalError.value = ''

  if (!validateTaskForm()) {
    return
  }

  modalLoading.value = true
  try {
    if (modalMode.value === 'create') {
      await tasksStore.createTask(getTaskPayload() as CreateTaskPayload)
    } else if (editingTaskId.value) {
      await tasksStore.updateTask(editingTaskId.value, getTaskPayload() as UpdateTaskPayload)
    }

    closeModal()
  } catch (error) {
    modalError.value = mapTaskError(error)
  } finally {
    modalLoading.value = false
  }
}

async function removeTask(taskId: string) {
  const confirmed = window.confirm('Удалить задачу? Она будет помечена как удаленная.')
  if (!confirmed) {
    return
  }

  listError.value = ''

  try {
    await tasksStore.deleteTask(taskId)
  } catch (error) {
    listError.value = mapTaskError(error)
  }
}

function applyFilters() {
  tasksStore.setFilters({
    status: filters.status,
    priority: filters.priority,
    search: filters.search,
  })
  updateRouteFromQuery()
}

function clearFilters() {
  filters.status = ''
  filters.priority = ''
  filters.search = ''

  tasksStore.setFilters({
    status: '',
    priority: '',
    search: '',
  })
  tasksStore.setSorting('created_at', 'desc')
  tasksStore.setLimit(20)
  limitModel.value = '20'
  updateRouteFromQuery()
}

function changeLimit(value: string) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return
  }

  limitModel.value = value
  tasksStore.setLimit(parsed)
  updateRouteFromQuery()
}

function changePage(page: number) {
  tasksStore.setPage(page)
  updateRouteFromQuery()
}

function sortBy(column: string) {
  const nextOrder =
    tasksStore.query.sort_by === column && tasksStore.query.sort_order === 'asc' ? 'desc' : 'asc'

  tasksStore.setSorting(column, nextOrder)
  updateRouteFromQuery()
}

function sortLabel(column: string) {
  if (sortState.value.by !== column) {
    return ''
  }
  return sortState.value.order === 'asc' ? '▲' : '▼'
}
</script>

<template>
  <section class="page-stack" data-testid="tasks-page">
    <div class="page-title-row">
      <div>
        <h1>Задачи</h1>
        <p class="subtle">Серверная пагинация, фильтры и сортировка в одном экране.</p>
      </div>
      <BaseButton @click="openCreateModal" data-testid="open-create-task">Новая задача</BaseButton>
    </div>

    <AlertBanner v-if="listError" type="error" :message="listError" />

    <section class="card filters-grid">
      <BaseSelect
        v-model="filters.status"
        id="filter-status"
        label="Статус"
        :options="statusFilterOptions"
        data-testid="filter-status"
        @update:modelValue="applyFilters"
      />
      <BaseSelect
        v-model="filters.priority"
        id="filter-priority"
        label="Приоритет"
        :options="priorityFilterOptions"
        data-testid="filter-priority"
        @update:modelValue="applyFilters"
      />
      <label class="field">
        <span class="field__label">Поиск</span>
        <input
          v-model="filters.search"
          class="field__input"
          type="search"
          placeholder="По title или description"
          @keyup.enter="applyFilters"
          data-testid="task-search-input"
        />
      </label>
      <div class="filters-actions">
        <BaseButton variant="secondary" @click="applyFilters" data-testid="apply-filters">
          Применить
        </BaseButton>
        <BaseButton variant="ghost" @click="clearFilters">Сбросить</BaseButton>
      </div>
    </section>

    <section class="card">
      <div class="table-toolbar">
        <label class="field field--inline">
          <span class="field__label">На странице</span>
          <BaseSelect
            id="page-limit"
            :model-value="limitModel"
            :options="limitOptions"
            data-testid="page-limit"
            @update:modelValue="changeLimit"
          />
        </label>
      </div>

      <div v-if="tasksStore.loading" class="table-loader">
        <LoaderSpinner />
      </div>

      <BaseTable v-else>
        <template #head>
          <tr>
            <th>
              <button type="button" class="sort-btn" @click="sortBy('title')">
                Название {{ sortLabel('title') }}
              </button>
            </th>
            <th>
              <button type="button" class="sort-btn" @click="sortBy('status')">
                Статус {{ sortLabel('status') }}
              </button>
            </th>
            <th>
              <button type="button" class="sort-btn" @click="sortBy('priority')">
                Приоритет {{ sortLabel('priority') }}
              </button>
            </th>
            <th>
              <button type="button" class="sort-btn" @click="sortBy('due_date')">
                Дедлайн {{ sortLabel('due_date') }}
              </button>
            </th>
            <th>
              <button type="button" class="sort-btn" @click="sortBy('updated_at')">
                Обновлена {{ sortLabel('updated_at') }}
              </button>
            </th>
            <th>Действия</th>
          </tr>
        </template>

        <template #body>
          <tr v-if="!tasksStore.items.length">
            <td colspan="6" class="empty-cell">Пока нет задач с выбранными фильтрами.</td>
          </tr>

          <tr v-for="task in tasksStore.items" :key="task.id" :data-testid="`task-row-${task.id}`">
            <td>
              <p class="task-title">{{ task.title }}</p>
              <p class="task-description">{{ task.description || 'Без описания' }}</p>
            </td>
            <td>
              <span class="tag" :class="`tag--status-${task.status}`">{{ STATUS_LABELS[task.status] || task.status }}</span>
            </td>
            <td>
              <span class="tag" :class="`tag--priority-${task.priority}`">
                {{ PRIORITY_LABELS[task.priority] || task.priority }}
              </span>
            </td>
            <td>{{ formatDate(task.due_date) }}</td>
            <td>{{ formatDate(task.updated_at) }}</td>
            <td>
              <div class="row-actions">
                <BaseButton variant="secondary" size="sm" @click="openEditModal(task)">Изменить</BaseButton>
                <BaseButton variant="danger" size="sm" @click="removeTask(task.id)">Удалить</BaseButton>
              </div>
            </td>
          </tr>
        </template>
      </BaseTable>

      <BasePagination
        :page="tasksStore.meta.page"
        :limit="tasksStore.meta.limit"
        :total="tasksStore.meta.total"
        @change="changePage"
      />
    </section>

    <BaseModal
      :open="modalOpen"
      :title="modalMode === 'create' ? 'Новая задача' : 'Редактирование задачи'"
      @close="closeModal"
    >
      <form class="stack" @submit.prevent="submitTask" data-testid="task-modal-form">
        <AlertBanner v-if="modalError" type="error" :message="modalError" />

        <BaseInput
          id="task-title"
          v-model="taskForm.title"
          label="Название"
          placeholder="Например: Подготовить релиз"
          :error="taskFormErrors.title"
          data-testid="task-title-input"
        />

        <label class="field" for="task-description">
          <span class="field__label">Описание</span>
          <textarea
            id="task-description"
            v-model="taskForm.description"
            class="field__textarea"
            rows="3"
            placeholder="Короткий контекст задачи"
            data-testid="task-description-input"
          />
        </label>

        <div class="task-form-grid">
          <BaseSelect
            id="task-status"
            v-model="taskForm.status"
            label="Статус"
            :options="statusTaskOptions"
            data-testid="task-status-select"
          />
          <BaseSelect
            id="task-priority"
            v-model="taskForm.priority"
            label="Приоритет"
            :options="priorityTaskOptions"
            data-testid="task-priority-select"
          />
        </div>

        <label class="field" for="task-due-date">
          <span class="field__label">Дедлайн</span>
          <input
            id="task-due-date"
            v-model="taskForm.dueDate"
            class="field__input"
            type="datetime-local"
            data-testid="task-due-date-input"
          />
        </label>

        <div class="modal-actions">
          <BaseButton variant="ghost" type="button" @click="closeModal">Отмена</BaseButton>
          <BaseButton type="submit" :disabled="modalLoading" data-testid="task-save-submit">
            {{ modalLoading ? 'Сохраняем...' : 'Сохранить' }}
          </BaseButton>
        </div>
      </form>
    </BaseModal>
  </section>
</template>
