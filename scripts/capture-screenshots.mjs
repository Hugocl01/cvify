#!/usr/bin/env node
// Regenerates the product screenshots shown on the landing page (public/screens/*.webp):
// three scenes x light/dark, from a polished demo CV so they never show
// whatever random sample happens to load.
//
//   pnpm build && pnpm start -p 3100      (in another terminal)
//   pnpm screenshots                       (BASE_URL=http://localhost:3100 by default)
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { chromium } from '@playwright/test'

const BASE = process.env.BASE_URL ?? 'http://localhost:3100'
const OUT = path.join(process.cwd(), 'public/screens')
const WIDTH = 1280 // output width; the capture itself is 1440x900

const id = (prefix, i) => `${prefix}-${i}`

const PERSONAS = {
  es: {
    docName: 'Mi CV',
    fullName: 'Elena Marín',
    email: 'elena.marin@correo.com',
    phone: '+34 612 345 678',
    site: 'elenamarin.design',
    linkedin: 'linkedin.com/in/elenamarin',
    jobTitle: 'Diseñadora de producto',
    location: 'Valencia, España',
    summary: 'Diseñadora de producto con 7 años de experiencia llevando ideas desde la investigación hasta su lanzamiento. Me muevo bien entre diseño, datos y desarrollo.',
    experiences: [
      ['Quantia Labs', 'Diseñadora de producto sénior', '2022-03', '', 'Lidero el rediseño del onboarding de la app, reduciendo el abandono del primer uso del 41 % al 19 %.\nCreé el sistema de diseño que usan 6 equipos.'],
      ['Nimbus Data', 'Diseñadora UX/UI', '2019-06', '2022-02', 'Diseñé el panel de analítica usado por más de 2.000 clientes.\nCoordiné tests de usabilidad quincenales con usuarios reales.'],
      ['Luma Studio', 'Diseñadora gráfica', '2017-09', '2019-05', 'Identidad visual y piezas digitales para 25 marcas locales.'],
    ],
    education: [['Universitat Politècnica de València', 'Grado en Diseño y Tecnologías Creativas', '2013-09', '2017-06']],
    skills: ['Figma', 'Design systems', 'Investigación de usuarios', 'Prototipado', 'Accesibilidad', 'HTML y CSS', 'Analítica de producto'],
    languages: [['Español', 'Nativo'], ['Inglés', 'C1']],
    certifications: [['Certificación en accesibilidad web (WAS)', 'IAAP', '2023-05']],
    apps: [
      ['Helix Health', 'Product designer sénior', 'wishlist'],
      ['Orbital', 'Diseñadora de producto', 'applied'],
      ['Kite & Co', 'UX lead', 'applied'],
      ['Nimbus Data', 'Diseñadora principal', 'interview'],
      ['Luma Studio', 'Head of design', 'offer'],
      ['Tandem', 'Diseñadora UX', 'rejected'],
    ],
  },
}

function buildDocument(locale, p) {
  return {
    kind: 'resume',
    id: 'demo-resume',
    name: p.docName,
    updatedAt: Date.now(),
    data: {
      personalInfo: { fullName: p.fullName, jobTitle: p.jobTitle, email: p.email, phone: p.phone, location: p.location, website: p.site, linkedin: p.linkedin, photo: null },
      summary: p.summary,
      experiences: p.experiences.map(([company, position, startDate, endDate, description], i) => ({ id: id('exp', i), company, position, startDate, endDate, description })),
      education: p.education.map(([institution, degree, startDate, endDate], i) => ({ id: id('edu', i), institution, degree, startDate, endDate, description: '' })),
      skills: p.skills,
      languages: p.languages.map(([name, level], i) => ({ id: id('lang', i), name, level })),
      certifications: p.certifications.map(([name, issuer, date], i) => ({ id: id('cert', i), name, issuer, date, url: '' })),
      projects: [],
      customSections: [],
    },
    settings: { template: 'nordic', primaryColor: '#0A66C2', fontFamily: 'sans', fontScale: 100, lineHeight: 1.5, contentLanguage: locale, spacing: 100, pageBreaks: [] },
  }
}

function buildApplications(p) {
  const day = (offset) => {
    const d = new Date(Date.now() + offset * 86400000)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const dates = { wishlist: [-1, ''], applied: [-6, 1], interview: [-12, 3], offer: [-20, ''], rejected: [-30, ''] }
  return p.apps.map(([company, role, status], i) => {
    const [back, follow] = dates[status]
    return {
      id: id('app', i), company, role, status, url: '', date: day(back), notes: '',
      followUpDate: follow === '' ? '' : day(follow), resumeId: status === 'wishlist' ? '' : 'demo-resume', letterId: '', updatedAt: Date.now() - i * 1000,
    }
  })
}

async function reachable() {
  try {
    return (await fetch(BASE)).ok
  } catch {
    return false
  }
}

if (!(await reachable())) {
  console.error(`Nothing is serving ${BASE}. Run \`pnpm build && pnpm start -p 3100\` first.`)
  process.exit(2)
}

fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? (process.env.CI ? undefined : 'chrome') })

try {
  for (const locale of ['es']) {
    const persona = PERSONAS[locale]
    const prefix = ''

    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        locale: 'es-ES',
        colorScheme: theme,
        reducedMotion: 'reduce',
      })
      await context.addInitScript(
        ({ doc, apps, theme }) => {
          if (localStorage.getItem('seeded')) return
          localStorage.setItem('seeded', '1')
          localStorage.setItem('theme', theme)
          localStorage.setItem('cvify-documents', JSON.stringify([doc]))
          localStorage.setItem('cvify-active-id', doc.id)
          localStorage.setItem('cvify-applications', JSON.stringify(apps))
          localStorage.setItem('cvify-gallery-view', 'preview')
        },
        { doc: buildDocument(locale, persona), apps: buildApplications(persona), theme },
      )
      const page = await context.newPage()

      const save = async (scene) => {
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(900)
        const png = await page.screenshot({ type: 'png' })
        const file = path.join(OUT, `${scene}-${theme}.webp`)
        await sharp(png).resize({ width: WIDTH }).webp({ quality: 80 }).toFile(file)
        console.log(`  ${path.relative(process.cwd(), file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`)
      }

      await page.goto(`${BASE}${prefix}/editor`)
      await page.locator('.resume-page').first().waitFor()
      await page.getByRole('status').filter({ hasText: /Guardado/ }).waitFor()
      await save('editor')

      await page.goto(`${BASE}${prefix}/templates`)
      await page.locator('.origin-top-left').nth(5).waitFor()
      await save('gallery')

      await page.goto(`${BASE}${prefix}/applications`)
      await page.locator('article').first().waitFor()
      await save('applications')

      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log('Done.')
