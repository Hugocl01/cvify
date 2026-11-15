import { allowPlainHttp, expect, test } from './fixtures'
import { inputValues, openEditorWithSample } from './helpers'

// The test server keeps the encrypted blobs in memory (SHARE_STORE=memory), shared by every browser context,
// which is exactly what two devices of one person look like.

test('two devices stay in step through a sync code', async ({ browser, browserName }) => {
  const device = async () => {
    const context = await browser.newContext()
    await allowPlainHttp(context, browserName)
    return context.newPage()
  }
  const laptop = await device()
  const phone = await device()

  // The laptop has a CV and turns sync on.
  await openEditorWithSample(laptop)
  const name = (await laptop.getByLabel('Nombre completo').inputValue()).trim()
  expect(name).not.toBe('')
  await laptop.goto('/dashboard')
  await laptop.getByRole('button', { name: 'Activar sincronización' }).click()
  const code = (await laptop.getByTestId('sync-code').innerText()).trim()
  expect(code).toMatch(/^([A-Z2-7]{4}-){7}[A-Z2-7]{4}$/)
  await expect(laptop.getByRole('status').filter({ hasText: /Sincronizado/ })).toBeVisible()

  // The phone has nothing yet; a mistyped code is refused without starting a new group.
  await phone.goto('/dashboard')
  await phone.getByRole('button', { name: 'Ya tengo un código' }).click()
  await phone.getByLabel('Código de sincronización').fill(code.replace(/^./, code[0] === 'A' ? 'B' : 'A'))
  await phone.getByRole('button', { name: 'Enlazar' }).click()
  await expect(phone.getByRole('region', { name: 'Sincronizar entre dispositivos' }).getByRole('alert')).toContainText('no hay ninguna sincronización con ese código')

  // The right code brings the laptop's CV in.
  await phone.getByLabel('Código de sincronización').fill(code.toLowerCase())
  await phone.getByRole('button', { name: 'Enlazar' }).click()
  await expect(phone.getByRole('status').filter({ hasText: /Sincronizado/ })).toBeVisible()
  await phone.goto('/editor')
  await expect.poll(() => inputValues(phone)).toEqual(expect.arrayContaining([name]))

  // An edit on the phone reaches the laptop.
  const summary = 'Resumen escrito desde el móvil'
  await phone.getByRole('button', { name: /Perfil profesional/ }).click()
  await phone.getByPlaceholder(/^2-4 frases sobre quién er/).fill(summary)
  await phone.goto('/dashboard') // leaving the editor saves what was typed
  await phone.getByRole('button', { name: 'Sincronizar ahora' }).click()
  await expect(phone.getByRole('status').filter({ hasText: /Sincronizado/ })).toBeVisible()

  await laptop.reload()
  await laptop.getByRole('button', { name: 'Sincronizar ahora' }).click()
  await expect(laptop.getByRole('status').filter({ hasText: /Sincronizado/ })).toBeVisible()
  await laptop.goto('/editor')
  await laptop.getByRole('button', { name: /Perfil profesional/ }).click()
  await expect(laptop.getByPlaceholder(/^2-4 frases sobre quién er/)).toHaveValue(summary)
})

test('the sync card can be turned off again, and shows the code only on request', async ({ page }) => {
  await openEditorWithSample(page)
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Activar sincronización' }).click()
  await expect(page.getByTestId('sync-code')).toBeVisible()

  await page.getByRole('button', { name: 'Ocultar código' }).click()
  await expect(page.getByTestId('sync-code')).toBeHidden()

  await page.getByRole('button', { name: 'Desactivar' }).click()
  await page.getByRole('button', { name: 'Desactivar y borrar del servidor' }).click()
  await expect(page.getByRole('button', { name: 'Activar sincronización' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('cvify-sync-code'))).toBeNull()
})

test('the server never receives anything readable', async ({ page }) => {
  const uploads: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/sync/') && request.method() === 'PUT') uploads.push(request.postData() ?? '')
  })
  await openEditorWithSample(page)
  const name = (await page.getByLabel('Nombre completo').inputValue()).trim()
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Activar sincronización' }).click()
  await expect(page.getByTestId('sync-code')).toBeVisible()

  expect(uploads.length).toBeGreaterThan(0)
  for (const body of uploads) {
    expect(body).not.toContain(name)
    expect(body).not.toContain('ejemplo.com')
  }
  const code = (await page.getByTestId('sync-code').innerText()).trim()
  expect(uploads.join('')).not.toContain(code.replace(/-/g, ''))
})

test('a link or QR code opens the dashboard ready to link, and the code never stays in the address bar', async ({ page, browser, browserName }) => {
  // One device turns sync on and shows its code.
  await openEditorWithSample(page)
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Activar sincronización' }).click()
  const code = (await page.getByTestId('sync-code').innerText()).trim()
  await expect(page.getByRole('img', { name: 'Código QR para enlazar otro dispositivo' })).toBeVisible()

  // Another opens the link the QR holds.
  const context = await browser.newContext()
  await allowPlainHttp(context, browserName)
  const phone = await context.newPage()
  await phone.goto(`/dashboard#sync=${code}`)
  await expect(phone.getByLabel('Código de sincronización')).toHaveValue(code)
  await expect(phone.getByText('Has abierto un enlace de sincronización')).toBeVisible()
  expect(phone.url()).not.toContain('sync=')

  await phone.getByRole('button', { name: 'Enlazar' }).click()
  await expect(phone.getByRole('status').filter({ hasText: /Sincronizado/ })).toBeVisible()
})
