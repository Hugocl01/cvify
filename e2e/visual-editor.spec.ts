import { test, expect, type Page } from '@playwright/test'
import { compareSnapshots } from './snapshots'

// The editor's markup in the states people meet it in: empty, with a sample, its menu, each confirmation, the
// command palette — for a CV and for a letter, on a desktop and on a phone. Catches an accidental change to the
// shared editor pieces (header, layout, dialogs).

// One worker for the whole file: the four tests add their entries to the same snapshot file.
test.describe.configure({ mode: 'serial' })
test.setTimeout(150_000)

/** The page's HTML without what changes from run to run (toasts fading out, scripts, inline animation styles, generated ids). */
const grab = async (page: Page) => {
  await page.waitForTimeout(1200)
  return page.evaluate(() => {
    const copy = document.body.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[data-sonner-toaster], [data-sonner-toast], script').forEach((node) => node.remove())
    return copy.innerHTML
      .replace(/ style="[^"]*"/g, '')
      .replace(/radix-[«»\w:-]+/g, 'radix-X')
      .replace(/_r_[0-9a-z]+_/g, '_r_X_')
      .replace(/Dnd(DescribedBy|LiveRegion)-\d+/g, 'Dnd$1-X') // dnd-kit numbers its helper elements by a counter that depends on how often it mounted
      .replace(/data-radix-[\w-]+="[^"]*"/g, '')
  })
}

const click = async (page: Page, name: string | RegExp, role: 'button' | 'menuitem' | 'tab' = 'button') => {
  const target = page.getByRole(role, { name }).first()
  await page.evaluate(() => window.scrollTo(0, 0))
  await target.scrollIntoViewIfNeeded().catch(() => {})
  await target.click({ force: true })
}

for (const [label, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]] as const) {
  test.describe(label, () => {
    test.use({ viewport, reducedMotion: 'reduce' })
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        Math.random = () => 0.37
      })
      // A letter drafted from an offer carries today's date: without a fixed date the snapshots would change daily.
      await page.clock.setFixedTime(new Date('2026-03-02T10:00:00'))
    })

    test('the CV editor', async ({ page }, testInfo) => {
      const states: Record<string, string> = {}
      await page.goto('/editor')
      states[`${label}|resume|empty`] = await grab(page)
      await click(page, /Cargar CV de ejemplo/)
      states[`${label}|resume|sample`] = await grab(page)

      await click(page, 'Mi CV')
      states[`${label}|resume|menu`] = await grab(page)
      await click(page, 'Renombrar', 'menuitem')
      states[`${label}|resume|rename`] = await grab(page)
      await page.keyboard.press('Escape')
      await click(page, 'Mi CV')
      await click(page, 'Eliminar', 'menuitem')
      states[`${label}|resume|delete`] = await grab(page)
      await page.keyboard.press('Escape')
      await click(page, 'Cargar ejemplo')
      states[`${label}|resume|sample-confirm`] = await grab(page)
      await page.keyboard.press('Escape')
      await page.keyboard.press('Control+K')
      states[`${label}|resume|palette`] = await grab(page)
      await page.keyboard.press('Escape')
      if (label === 'mobile') {
        await click(page, 'Vista previa', 'tab')
        states[`${label}|resume|preview-tab`] = await grab(page)
      }
      expect(await compareSnapshots('editor', states, testInfo)).toEqual([])
    })

    test('the letter editor', async ({ page }, testInfo) => {
      const states: Record<string, string> = {}
      await page.goto('/editor')
      await click(page, /Cargar CV de ejemplo/)
      await click(page, 'Adaptar')
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('textbox').first().fill('Buscamos persona para gestión de proyectos y análisis de datos.')
      await dialog.getByPlaceholder('Empresa').fill('Initech')
      await dialog.getByPlaceholder('Puesto').fill('Responsable')
      await dialog.getByRole('button', { name: 'Crear borrador de carta' }).click()
      await page.getByText('Borrador creado').waitFor()
      states[`${label}|letter|draft`] = await grab(page)

      await click(page, /Carta para Initech|Initech/)
      states[`${label}|letter|menu`] = await grab(page)
      await click(page, 'Renombrar', 'menuitem')
      states[`${label}|letter|rename`] = await grab(page)
      await page.keyboard.press('Escape')
      await click(page, /Carta para Initech|Initech/)
      await click(page, 'Eliminar', 'menuitem')
      states[`${label}|letter|delete`] = await grab(page)
      await page.keyboard.press('Escape')
      await click(page, 'Cargar ejemplo')
      states[`${label}|letter|sample-confirm`] = await grab(page)
      await page.keyboard.press('Escape')
      await page.keyboard.press('Control+K')
      states[`${label}|letter|palette`] = await grab(page)
      expect(await compareSnapshots('editor', states, testInfo)).toEqual([])
    })
  })
}
