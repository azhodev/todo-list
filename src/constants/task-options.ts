export const TASK_STATUS_OPTIONS = ['open', 'in_progress', 'done'] as const
export const TASK_PRIORITY_OPTIONS = ['low', 'normal', 'high'] as const

export const STATUS_LABELS: Record<string, string> = {
  open: 'Открыта',
  in_progress: 'В работе',
  done: 'Готово',
}

export const PRIORITY_LABELS: Record<string, string> = {
  low: 'Низкий',
  normal: 'Обычный',
  high: 'Высокий',
}
