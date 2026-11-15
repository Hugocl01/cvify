import { expect, test } from './fixtures'
import { openEditorWithSample } from './helpers'

// Tabs of one browser share one IndexedDB. Each used to work from the list it loaded and write all of it back, so
// the later save wiped what the other had added. They now tell each other when they save.

test('a document made in one tab shows up in the other without reloading', async ({ context }) => {
  const editor = await context.newPage()
  await openEditorWithSample(editor)

  const dashboard = await context.newPage()
  await dashboard.goto('/dashboard')
  await expect(dashboard.getByRole('button', { name: 'Abrir' })).toHaveCount(1)

  await editor.getByRole('button', { name: 'Mi CV' }).click()
  await editor.getByRole('menuitem', { name: 'Nuevo CV' }).click()

  await expect(dashboard.getByRole('button', { name: 'Abrir' })).toHaveCount(2, { timeout: 10_000 })
})

test("saving in one tab doesn't erase what the other added", async ({ context }) => {
  const first = await context.newPage()
  await openEditorWithSample(first)
  const second = await context.newPage()
  await second.goto('/editor')
  await expect(second.getByLabel('Nombre completo')).toBeVisible()

  await first.getByRole('button', { name: 'Mi CV' }).click()
  await first.getByRole('menuitem', { name: 'Nuevo CV' }).click()
  // The second tab saves its own edit straight away.
  await second.getByLabel('Nombre completo').fill('Escrito en la otra pestaña')

  const dashboard = await context.newPage()
  await dashboard.waitForTimeout(1500) // let both tabs finish their saves
  await dashboard.goto('/dashboard')
  await expect(dashboard.getByRole('button', { name: 'Abrir' })).toHaveCount(2, { timeout: 10_000 })
})

test('the shared store follows you between screens without reloading', async ({ page }) => {
  await openEditorWithSample(page)
  const name = await page.getByLabel('Nombre completo').inputValue()
  await page.goto('/dashboard')
  await expect(page.getByRole('button', { name: 'Abrir' })).toHaveCount(1)
  await page.getByRole('button', { name: 'Abrir' }).click()
  await expect(page).toHaveURL(/\/editor/)
  await expect(page.getByLabel('Nombre completo')).toHaveValue(name)
})
