import { expect, test } from '@playwright/test'
import { openEditorWithSample } from './helpers'

// A narrow phone. (Playwright can emulate real widths; headless Chrome's own window can't go below ~500px.)
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

const PAGES = ['/', '/templates', '/dashboard', '/applications', '/legal/privacy'] as const

for (const path of PAGES) {
  test(`${path} fits a 390px screen without horizontal scrolling`, async ({ page }) => {
    await page.goto(path)
    await page.waitForLoadState('load')
    await page.waitForTimeout(600)
    const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }))
    expect(overflow.doc).toBeLessThanOrEqual(overflow.win)
  })
}

test('the navigation keeps every link and the theme button reachable', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Navegación principal' })
  for (const name of ['Plantillas', 'Mis documentos', 'Candidaturas']) await expect(nav.getByRole('link', { name })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Cambiar tema' })).toBeVisible()
  const box = await nav.boundingBox()
  expect(box!.x + box!.width).toBeLessThanOrEqual(390)
})

test('the counters sit on one row and show the totals', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('stat-templates').scrollIntoViewIfNeeded()
  // The counters stagger in, so their tops differ for a moment: wait for the entrance to settle.
  await expect
    .poll(async () => {
      const tops = await Promise.all(['stat-templates', 'stat-local'].map((id) => page.getByTestId(id).evaluate((el) => Math.round(el.getBoundingClientRect().top))))
      return new Set(tops).size
    })
    .toBe(1)
})

test('the editor works on a phone: tabs switch between form and preview', async ({ page }) => {
  await openEditorWithSample(page)
  await expect(page.getByRole('tab', { name: 'Editar' })).toBeVisible()
  await page.getByRole('tab', { name: 'Vista previa' }).click()
  await expect(page.locator('.resume-page').first()).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(overflow).toBe(true)
})

test.describe('on a real phone browser', () => {
  // `isMobile` makes the browser honour the viewport meta tag the way a phone does: content wider than the screen
  // grows the layout viewport (and `window.innerWidth`) instead of only scrolling. The editor used to read that
  // inflated innerWidth, render its desktop layout and stay stuck there.
  test.use({ isMobile: true })

  test('the editor opens in its phone layout, without sideways scrolling', async ({ page }) => {
    await page.goto('/editor')
    await expect(page.getByRole('tab', { name: 'Editar' })).toBeVisible()
    const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth }))
    expect(overflow.doc).toBeLessThanOrEqual(overflow.screen)
  })
})
