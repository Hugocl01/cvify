import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { fixture, openEditorWithSample } from './helpers'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

async function expectNoViolations(page: Page) {
  // Let entrance fades finish (reduced motion keeps opacity transitions): axe measures the colours it sees right now.
  await page.waitForTimeout(900)
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  expect(violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`accessibility (${scheme})`, () => {
    // Reduced motion: axe samples colours, and would otherwise catch elements half-way through a fade.
    test.use({ colorScheme: scheme, reducedMotion: 'reduce' })

    for (const [name, path] of [
      ['landing', '/'],
      ['template gallery', '/templates'],
      ['dashboard', '/dashboard'],
      ['applications', '/applications'],
      ['privacy policy', '/legal/privacy'],
      ['expired short link', '/s/aaaaaaaaaaa'],
      ['invalid share link', '/share#no-es-valido'],
    ] as const) {
      test(name, async ({ page }) => {
        await page.goto(path)
        await page.waitForLoadState('load')
        await expectNoViolations(page)
      })
    }

    test('editor', async ({ page }) => {
      await openEditorWithSample(page)
      await expectNoViolations(page)
    })

    test('editor with link-heavy content (links in the hidden export copies must not take focus)', async ({ page }) => {
      await page.goto('/editor')
      await page.locator('input[type=file][accept*="json"]').setInputFiles(fixture('jsonresume-volunteer.json'))
      await expect(page.getByText('importado')).toBeVisible()
      await expectNoViolations(page)
    })

    test('all templates with real content have enough contrast', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('cvify-gallery-view', 'preview'))
      await page.goto('/templates')
      for (let y = 0; y < 9000; y += 900) {
        await page.evaluate((top) => window.scrollTo(0, top), y)
        await page.waitForTimeout(150)
      }
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2aa']).include('main').analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([])
    })
  })
}
