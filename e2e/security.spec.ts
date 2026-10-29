import { expect, test, type Page } from '@playwright/test'
import { compressToEncodedURIComponent } from 'lz-string'
import { fixture, openEditorWithSample } from './helpers'

/** Records every Content-Security-Policy violation the page triggers (a blocked request means something is broken or something sneaky happened). */
async function watchCsp(page: Page) {
  await page.addInitScript(() => {
    ;(window as unknown as { __csp: string[] }).__csp = []
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`))
  })
  return () => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)
}

const hostileResume = (overrides: object = {}) => ({
  app: 'cvify',
  kind: 'resume',
  id: 'evil',
  name: 'Evil',
  settings: { template: 'linkedin', primaryColor: 'url(https://evil.example/x)', contentLanguage: 'es' },
  data: {
    personalInfo: { fullName: 'Mala Persona', jobTitle: 'Hacker', email: 'a@b.co', photo: 'https://evil.example/pixel.png' },
    experiences: [],
    projects: [{ id: 'p', name: 'Proyecto', description: 'x', url: 'javascript:window.__pwned=1', technologies: [] }],
    ...overrides,
  },
})

test.describe('response headers', () => {
  test('every page carries the hardening headers, and no framework banner', async ({ request }) => {
    for (const path of ['/', '/editor', '/templates', '/api/share']) {
      const res = await request.get(path)
      const h = res.headers()
      expect(h['x-content-type-options'], path).toBe('nosniff')
      expect(h['x-frame-options'], path).toBe('SAMEORIGIN')
      expect(h['strict-transport-security'], path).toContain('max-age=')
      expect(h['cross-origin-opener-policy'], path).toBe('same-origin')
      expect(h['permissions-policy'], path).toContain('camera=()')
      expect(h['x-powered-by'], path).toBeUndefined()
      const csp = h['content-security-policy']
      expect(csp, path).toContain("default-src 'self'")
      expect(csp, path).toContain("object-src 'none'")
      expect(csp, path).toContain("frame-ancestors 'self'")
      expect(csp, path).not.toContain('unsafe-eval')
      expect(csp, path).not.toMatch(/https?:\/\//) // nothing is allowed from another origin
    }
  })

  test('API responses are never cached or indexed', async ({ request }) => {
    const res = await request.get('/api/share')
    expect(res.headers()['cache-control']).toContain('no-store')
    expect(res.headers()['x-robots-tag']).toContain('noindex')
  })

  test('a short link page sends no referrer', async ({ request }) => {
    expect((await request.get('/s/aaaaaaaaaaa')).headers()['referrer-policy']).toBe('no-referrer')
  })
})

test.describe('the policy does not break any feature', () => {
  test('landing, gallery, applications and the editor trigger no violations', async ({ page }) => {
    const violations = await watchCsp(page)
    for (const path of ['/', '/templates', '/dashboard', '/applications', '/legal/privacy']) {
      await page.goto(path)
      await page.waitForLoadState('load')
      await page.waitForTimeout(400)
    }
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Plantilla' }).click()
    await page.keyboard.press('Escape')
    expect(await violations()).toEqual([])
  })

  test('exporting (PDF, Word) and importing (PDF, Word) work under the policy', async ({ page }) => {
    const violations = await watchCsp(page)
    await openEditorWithSample(page)

    await page.getByRole('button', { name: 'Descargar' }).click()
    const pdf = page.waitForEvent('download', { timeout: 30_000 })
    await page.getByRole('menuitem', { name: 'Descargar PDF' }).click()
    expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/)

    await page.getByRole('button', { name: 'Descargar' }).click()
    const word = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Descargar Word' }).click()
    expect((await word).suggestedFilename()).toMatch(/\.docx$/)

    await page.locator('input[type=file][accept*="pdf"]').setInputFiles(fixture('linkedin.pdf'))
    await expect(page.getByText('Importado «Daniel Ortega»')).toBeVisible({ timeout: 15_000 })
    await page.locator('input[type=file][accept*="docx"]').setInputFiles(fixture('cv.docx'))
    await expect(page.getByText('Importado «Marcos Delgado Ruiz»')).toBeVisible()

    expect(await violations()).toEqual([])
  })

  test('encrypted short links, the service worker and offline work under the policy', async ({ page, context }) => {
    const violations = await watchCsp(page)
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Mi CV' }).click()
    await page.getByRole('menuitem', { name: 'Compartir' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Crear enlace corto' }).click()
    await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Enlace corto creado' })).toBeVisible()
    await page.keyboard.press('Escape')

    await expect(page.locator('html')).toHaveAttribute('data-offline-ready', 'true', { timeout: 60_000 })
    await context.setOffline(true)
    await page.goto('/templates')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await violations()).toEqual([])
  })
})

test.describe('documents from strangers cannot attack the viewer', () => {
  test('a javascript: project link is not rendered as a link, and nothing runs', async ({ page }) => {
    let dialog = false
    page.on('dialog', (d) => {
      dialog = true
      void d.dismiss()
    })
    const requests: string[] = []
    page.on('request', (r) => requests.push(r.url()))

    await page.goto('/editor')
    await page.locator('input[type=file][accept*="json"]').setInputFiles({ name: 'evil.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(hostileResume())) })
    await expect(page.getByText('importado')).toBeVisible()
    await expect(page.locator('.resume-page').first()).toContainText('Proyecto')

    const jsLinks = await page.locator('a[href^="javascript:" i]').count()
    expect(jsLinks).toBe(0)
    // Click whatever link a project icon would have been: nothing should execute.
    for (const link of await page.locator('.resume-page a').all()) await link.click({ force: true, noWaitAfter: true }).catch(() => {})
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined()
    expect(dialog).toBe(false)

    // The photo field held a remote URL: it must not have been fetched, nor rendered.
    expect(requests.some((u) => u.includes('evil.example'))).toBe(false)
    expect(await page.locator('img[src*="evil.example"]').count()).toBe(0)
  })

  test('a hostile share link renders safely too', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (r) => requests.push(r.url()))
    await page.goto(`/share#${compressToEncodedURIComponent(JSON.stringify(hostileResume()))}`)
    await expect(page.getByText('Estás viendo un documento compartido')).toBeVisible()
    expect(await page.locator('a[href^="javascript:" i]').count()).toBe(0)
    expect(requests.some((u) => u.includes('evil.example'))).toBe(false)
  })

  test('a decompression bomb in a link is refused instead of freezing the page', async ({ page }) => {
    const bomb = compressToEncodedURIComponent('{"app":"cvify","pad":"' + 'a'.repeat(600_000) + '"}')
    const started = Date.now()
    await page.goto(`/share#${bomb}`)
    await expect(page.getByText('Enlace no válido')).toBeVisible({ timeout: 10_000 })
    expect(Date.now() - started).toBeLessThan(10_000)
  })

  test('an oversized JSON file is rejected before it is read', async ({ page }) => {
    await page.goto('/editor')
    await page.locator('input[type=file][accept*="json"]').setInputFiles({ name: 'huge.json', mimeType: 'application/json', buffer: Buffer.alloc(41 * 1024 * 1024, 32) })
    await expect(page.getByText('El archivo es demasiado grande para importarlo.')).toBeVisible()
  })
})
