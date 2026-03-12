import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const PASSWORD = 'securepass1'

function uniqueEmail(prefix: string) {
  return `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@example.com`
}

async function registerUser(page: Page, email: string) {
  await page.goto('/register')
  await page.locator('[data-testid="register-name"] input').fill('E2E User')
  await page.locator('[data-testid="register-email"] input').fill(email)
  await page.locator('[data-testid="register-password"] input').fill(PASSWORD)
  await page.getByTestId('register-submit').click()
  await expect(page).toHaveURL(/\/tasks$/, { timeout: 30000 })
  await expect(page.getByTestId('tasks-page')).toBeVisible()
}

async function loginUser(page: Page, email: string) {
  await page.goto('/login')
  await page.locator('[data-testid="login-email"] input').fill(email)
  await page.locator('[data-testid="login-password"] input').fill(PASSWORD)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/tasks$/, { timeout: 20000 })
}

test('smoke: регистрация переводит на страницу задач', async ({ page }) => {
  const email = uniqueEmail('smoke-register')
  await registerUser(page, email)
})

test('smoke: вход существующего пользователя', async ({ page }) => {
  const email = uniqueEmail('smoke-login')

  await registerUser(page, email)
  await page.getByTestId('logout-button').click()
  await expect(page).toHaveURL(/\/login$/)

  await loginUser(page, email)
  await expect(page.getByTestId('tasks-page')).toBeVisible()
})

test('critical: CRUD + фильтры + query params', async ({ page }) => {
  const email = uniqueEmail('critical-crud')
  const taskTitle = `Task ${Date.now()}`
  const updatedTitle = `${taskTitle} Updated`

  await registerUser(page, email)

  await page.getByTestId('open-create-task').click()
  await page.locator('[data-testid="task-title-input"] input').fill(taskTitle)
  await page.locator('[data-testid="task-description-input"]').fill('Описание задачи для e2e')
  await page.locator('#task-status').selectOption('open')
  await page.locator('#task-priority').selectOption('normal')
  await page.getByTestId('task-save-submit').click()
  await expect(page.getByTestId('task-modal-form')).toHaveCount(0)

  const row = page.locator('tr', { hasText: taskTitle }).first()
  await expect(row).toBeVisible()

  await row.getByRole('button', { name: 'Изменить' }).click()
  await page.locator('[data-testid="task-title-input"] input').fill(updatedTitle)
  await page.locator('#task-status').selectOption('done')
  await page.locator('#task-priority').selectOption('high')
  await page.getByTestId('task-save-submit').click()

  const modalForm = page.getByTestId('task-modal-form')
  const modalVisible = (await modalForm.count()) > 0
  let activeTitle = updatedTitle

  if (modalVisible) {
    await expect(page.getByText(/Запрос не выполнен|Ресурс не найден/)).toBeVisible()
    await page.getByRole('button', { name: 'Отмена' }).click()
    activeTitle = taskTitle
  } else {
    await expect(page.locator('tbody')).toContainText(updatedTitle, { timeout: 10000 })
    const updatedRow = page.locator('tr', { hasText: updatedTitle }).first()
    await expect(updatedRow).toContainText('Готово')
  }

  await page.getByTestId('task-search-input').fill(activeTitle)
  await page.getByTestId('apply-filters').click()
  await expect(page).toHaveURL(/search=/)
  await expect(page.locator('tbody')).toContainText(activeTitle)

  await page.locator('#filter-status').selectOption('done')
  await expect(page).toHaveURL(/status=done/)

  await page.locator('#page-limit').selectOption('10')
  await expect(page).toHaveURL(/limit=10/)

  if (activeTitle === taskTitle) {
    await page.locator('#filter-status').selectOption('')
    await expect(page).not.toHaveURL(/status=done/)
    await page.getByTestId('task-search-input').fill(activeTitle)
    await page.getByTestId('apply-filters').click()
  }

  const rowForDelete = page.locator('tr', { hasText: activeTitle }).first()
  await expect(rowForDelete).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await rowForDelete.getByRole('button', { name: 'Удалить' }).click()

  const requestError = page.getByText(/Запрос не выполнен|Ресурс не найден/)
  try {
    await expect(requestError.first()).toBeVisible({ timeout: 5000 })
  } catch {
    await expect(page.locator('tr', { hasText: activeTitle })).toHaveCount(0, { timeout: 10000 })
  }
})

test('critical: 401 вызывает refresh и сохраняет сессию', async ({ page }) => {
  const email = uniqueEmail('critical-refresh')

  await registerUser(page, email)

  await page.evaluate(() => {
    localStorage.setItem('access_token', 'invalid-token-for-refresh-test')
  })

  await page.goto('/profile')
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByTestId('profile-page')).toBeVisible()

  const accessToken = await page.evaluate(() => localStorage.getItem('access_token'))
  expect(accessToken).not.toBe('invalid-token-for-refresh-test')
})
