import { test, expect } from '@playwright/test'
import { buildShareFragment } from '../lib/share-link'
import { generateSampleCoverLetter } from '../lib/sample-cover-letter'
import { generateSampleResume } from '../lib/sample-resume'
import { TEMPLATE_IDS } from '../lib/template-registry'
import { compareSnapshots } from './snapshots'

// Every template, as a CV and as a letter, with fixed data (Spanish without a photo, English with one),
// rendered by the real app. Catches an accidental change to any of the 56 templates.

const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#888"/></svg>')
const VARIANTS = [{ lang: 'es', photo: false }, { lang: 'en', photo: true }] as const

function fragmentsFor(kind: 'resume' | 'cover-letter'): Record<string, string> {
  const random = Math.random
  Math.random = () => 0.37 // the samples pick a random name and fresh ids
  try {
    const out: Record<string, string> = {}
    for (const { lang, photo } of VARIANTS) {
      const resume = generateSampleResume(lang)
      resume.personalInfo.photo = photo ? PHOTO : null
      resume.personalInfo.linkedin = resume.personalInfo.linkedin || 'in/ana'
      const letter = { ...generateSampleCoverLetter(lang), personalInfo: { ...resume.personalInfo } }
      for (const id of TEMPLATE_IDS) {
        const settings = { template: id, primaryColor: '#2563eb', contentLanguage: lang } as never
        out[`${kind}|${id}|${lang}|${photo ? 'photo' : 'plain'}`] = kind === 'resume' ? buildShareFragment('resume', resume, settings, true) : buildShareFragment('cover-letter', letter as never, settings, true)
      }
    }
    return out
  } finally {
    Math.random = random
  }
}

for (const kind of ['resume', 'cover-letter'] as const) {
  test(`every ${kind === 'resume' ? 'CV' : 'letter'} template renders as it did`, async ({ page }, testInfo) => {
    test.setTimeout(240_000)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    const rendered: Record<string, string> = {}
    for (const [key, fragment] of Object.entries(fragmentsFor(kind))) {
      await page.goto('about:blank')
      await page.goto(`/share#${fragment}`)
      const sheet = page.locator('.resume-page-export').first()
      await sheet.waitFor({ state: 'attached', timeout: 10_000 })
      await page.waitForFunction(() => (document.querySelector('.resume-page-export')?.textContent ?? '').length > 80, undefined, { timeout: 10_000 })
      await page.waitForTimeout(100)
      rendered[key] = await sheet.evaluate((node) => node.outerHTML)
    }

    expect(errors).toEqual([])
    expect(await compareSnapshots(`templates-${kind}`, rendered, testInfo)).toEqual([])
  })
}
