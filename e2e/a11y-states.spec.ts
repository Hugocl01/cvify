import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { fixture, openEditorWithSample, waitForSnapshot } from './helpers'

/**
 * Accessibility beyond page loads: every dialog, menu and popover in its open state, the cover letter
 * editor, the shared views, the 404 and offline pages, and a narrow phone. axe checks WCAG 2.0–2.2 A/AA
 * plus best practices.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

async function expectNoViolations(page: Page, label: string, include?: string) {
  await page.waitForTimeout(900) // let entrance fades finish: axe measures the colours it sees right now
  let builder = new AxeBuilder({ page }).withTags(TAGS)
  if (include) builder = builder.include(include)
  // While a Radix dialog/menu is open the rest of the page is aria-hidden on purpose, so page-level rules
  // (one h1, one main, regions) can't see their landmarks, and its focusable controls are unreachable because
  // focus is trapped inside the overlay. Those rules are checked on the page itself, closed.
  const overlayOpen = await page.locator('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]').count()
  if (overlayOpen > 0) builder = builder.disableRules(['page-has-heading-one', 'landmark-one-main', 'region', 'aria-hidden-focus'])
  const { violations } = await builder.analyze()
  expect(violations.map((v) => `${label} — ${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')} ${v.nodes[0]?.any[0]?.message ?? ''}`)).toEqual([])
}

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64')

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`all pages (${scheme})`, () => {
    test.use({ colorScheme: scheme, reducedMotion: 'reduce' })

    for (const [name, path] of [
      ['cookies policy', '/legal/cookies'],
      ['terms', '/legal/terms'],
      ['404', '/esta-ruta-no-existe'],
      ['offline fallback', '/offline.html'],
    ] as const) {
      test(name, async ({ page }) => {
        await page.goto(path)
        await expectNoViolations(page, name)
      })
    }

    test('shared document view (ready state)', async ({ page }) => {
      await openEditorWithSample(page)
      await page.getByRole('button', { name: 'Mi CV' }).click()
      await page.getByRole('menuitem', { name: 'Compartir' }).click()
      const url = await page.getByRole('dialog').getByRole('textbox').first().inputValue()
      await page.goto(url)
      await expect(page.getByText('Estás viendo un documento compartido')).toBeVisible()
      await expectNoViolations(page, 'share view')
    })

    test('cover letter editor', async ({ page }) => {
      await page.goto('/templates')
      await page.getByRole('button', { name: 'Usar para carta' }).first().click()
      await expect(page).toHaveURL(/\/editor/)
      await expect(page.locator('.resume-page').first()).toBeVisible()
      await expectNoViolations(page, 'cover letter editor')
    })

    test('gallery with the compare dialog open', async ({ page }) => {
      await page.goto('/templates')
      const toggles = page.getByRole('button', { name: 'Añadir a comparar' })
      await toggles.nth(0).dispatchEvent('click')
      await toggles.nth(1).dispatchEvent('click')
      await page.getByRole('button', { name: 'Comparar', exact: true }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page, 'compare dialog')
    })

    test('dashboard with a document menu and the rename dialog', async ({ page }) => {
      await page.goto('/dashboard')
      await page.getByRole('button', { name: 'Más opciones' }).first().click()
      await expectNoViolations(page, 'document menu')
      await page.getByRole('menuitem', { name: 'Renombrar' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page, 'rename dialog')
    })

    test('applications: add dialog, card menu and a due reminder', async ({ page }) => {
      await page.addInitScript(() => {
        if (localStorage.getItem('cvify-applications')) return
        localStorage.setItem('cvify-applications', JSON.stringify([{ id: 'a1', company: 'Globex', role: 'Data engineer', status: 'applied', url: 'https://example.com', date: '2026-10-01', notes: '', followUpDate: '2000-01-01', resumeId: '', letterId: '', updatedAt: 1 }]))
      })
      await page.goto('/applications')
      await expectNoViolations(page, 'applications with reminder')
      await page.getByRole('button', { name: 'Más opciones' }).first().click()
      await expectNoViolations(page, 'application menu')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Nueva candidatura' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page, 'application dialog')
    })

    test.describe('editor overlays', () => {
      test.beforeEach(async ({ page }) => {
        await openEditorWithSample(page)
      })

      test('document menu', async ({ page }) => {
        await page.getByRole('button', { name: 'Mi CV' }).click()
        await expect(page.getByRole('menu')).toBeVisible()
        await expectNoViolations(page, 'document menu')
      })

      for (const [button, label] of [['Plantilla', 'template picker'], ['Color', 'colour picker'], ['Tipografía', 'typography'], ['Maquetación', 'layout']] as const) {
        test(`${label} popover`, async ({ page }) => {
          await page.getByRole('button', { name: button }).click()
          await expect(page.locator('[data-radix-popper-content-wrapper]')).toBeVisible()
          await expectNoViolations(page, label)
        })
      }

      test('download menu', async ({ page }) => {
        await page.getByRole('button', { name: 'Descargar' }).click()
        await expect(page.getByRole('menu')).toBeVisible()
        await expectNoViolations(page, 'download menu')
      })

      test('completeness popover', async ({ page }) => {
        await page.getByRole('button', { name: /completo|% completo|\d+ %/ }).first().click()
        await expect(page.locator('[data-radix-popper-content-wrapper]')).toBeVisible()
        await expectNoViolations(page, 'completeness')
      })

      test('review dialog, both tabs', async ({ page }) => {
        await page.getByRole('button', { name: 'Revisar' }).click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await expectNoViolations(page, 'review: content')
        await page.getByRole('tab', { name: 'Compatibilidad ATS' }).click()
        await expectNoViolations(page, 'review: ATS')
      })

      test('job match dialog with results', async ({ page }) => {
        await page.getByRole('button', { name: 'Adaptar' }).click()
        await page.getByRole('dialog').getByRole('textbox').first().fill('Buscamos experiencia en Kubernetes, Terraform y gestión de proyectos.')
        await expect(page.getByText('Te faltan')).toBeVisible()
        await expectNoViolations(page, 'job match')
      })

      test('history dialog', async ({ page }) => {
        await page.getByRole('button', { name: 'Mi CV' }).click()
        await page.getByRole('menuitem', { name: 'Historial de versiones' }).click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await expectNoViolations(page, 'history')
      })

      test('history comparison view', async ({ page }) => {
        await page.getByPlaceholder('Juan Pérez').fill('Persona de Prueba')
        await waitForSnapshot(page)
        await page.getByRole('button', { name: 'Mi CV' }).click()
        await page.getByRole('menuitem', { name: 'Historial de versiones' }).click()
        await page.getByRole('dialog').getByRole('button', { name: /Ver cambios/ }).first().click()
        await expect(page.getByRole('heading', { name: 'Comparar versiones' })).toBeVisible()
        await expectNoViolations(page, 'history comparison')
      })

      test('share dialog with a short link', async ({ page }) => {
        await page.getByRole('button', { name: 'Mi CV' }).click()
        await page.getByRole('menuitem', { name: 'Compartir' }).click()
        await page.getByRole('dialog').getByRole('button', { name: 'Crear enlace corto' }).click()
        await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Enlace corto creado' })).toBeVisible()
        await expectNoViolations(page, 'share dialog')
      })

      test('log-application dialog', async ({ page }) => {
        await page.getByRole('button', { name: 'Mi CV' }).click()
        await page.getByRole('menuitem', { name: 'Registrar candidatura' }).click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await expectNoViolations(page, 'log application')
      })

      test('command palette and shortcuts dialog', async ({ page }) => {
        await page.keyboard.press('ControlOrMeta+k')
        await expect(page.getByRole('dialog')).toBeVisible()
        await expectNoViolations(page, 'command palette')
        await page.keyboard.press('Escape')
        await page.keyboard.press('Shift+?')
        await expect(page.getByRole('dialog')).toBeVisible()
        await expectNoViolations(page, 'shortcuts')
      })

      test('photo crop dialog', async ({ page }) => {
        await page.locator('input[type=file][accept^="image"]').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG })
        await expect(page.getByRole('dialog')).toBeVisible()
        await expectNoViolations(page, 'photo crop')
      })

      test('a section opened in the form (experience with items)', async ({ page }) => {
        await page.locator('[data-slot=accordion-trigger]').filter({ hasText: 'Experiencia' }).click()
        await expectNoViolations(page, 'experience form')
      })

      test('sample imported from a PDF and a Word file keeps the page accessible', async ({ page }) => {
        await page.locator('input[type=file][accept*="docx"]').setInputFiles(fixture('cv.docx'))
        await expect(page.getByText('Importado «Marcos Delgado Ruiz»')).toBeVisible()
        await expectNoViolations(page, 'after import')
      })
    })
  })
}

test.describe('a narrow phone (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })

  for (const [name, path] of [['landing', '/'], ['gallery', '/templates'], ['dashboard', '/dashboard'], ['applications', '/applications'], ['privacy', '/legal/privacy']] as const) {
    test(name, async ({ page }) => {
      await page.goto(path)
      await expectNoViolations(page, `${name} (phone)`)
    })
  }

  test('editor: form tab, preview tab and the settings strip', async ({ page }) => {
    await openEditorWithSample(page)
    await expectNoViolations(page, 'editor form (phone)')
    await page.getByRole('tab', { name: 'Vista previa' }).click()
    await expectNoViolations(page, 'editor preview (phone)')
  })
})

test.describe('reflow and zoom (WCAG 1.4.4, 1.4.10)', () => {
  test('nothing needs horizontal scrolling at 320px wide (the equivalent of 400% zoom)', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 640 }, locale: 'es-ES' })
    const page = await context.newPage()
    for (const path of ['/', '/templates', '/dashboard', '/applications', '/legal/privacy', '/esta-ruta-no-existe']) {
      await page.goto(path)
      await page.waitForTimeout(500)
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
      expect(fits, `${path} overflows at 320px`).toBe(true)
    }
    await context.close()
  })

  test('text can be enlarged: 200% font size does not clip or hide controls on the landing page', async ({ page }) => {
    await page.goto('/')
    await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
    await page.waitForTimeout(400)
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
    expect(fits).toBe(true)
    await expect(page.getByRole('link', { name: 'Crear mi CV gratis' }).first()).toBeVisible()
  })

  test('user text-spacing overrides (WCAG 1.4.12) do not break the editor', async ({ page }) => {
    await openEditorWithSample(page)
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }' })
    await page.waitForTimeout(400)
    await expect(page.getByRole('button', { name: 'Descargar' })).toBeVisible()
    await expect(page.getByPlaceholder('Juan Pérez')).toBeVisible()
  })
})
