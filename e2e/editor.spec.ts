import { expect, test } from './fixtures'
import { fixture, inputValues, openEditorWithSample, waitForSnapshot } from './helpers'

test.describe('editor', () => {
  test('autosaves and keeps the CV across a reload', async ({ page }) => {
    await openEditorWithSample(page)
    const name = page.getByPlaceholder('Juan Pérez')
    await name.fill('Persona de Prueba')
    await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible()

    await page.reload()
    await expect(page.getByPlaceholder('Juan Pérez')).toHaveValue('Persona de Prueba')
  })

  test('a very quick navigation away does not lose the last edit', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByPlaceholder('Juan Pérez').fill('Cambio al vuelo')
    await page.goto('/dashboard') // leaves within the debounce window: the pagehide flush must save it
    await page.goto('/editor')
    await expect(page.getByPlaceholder('Juan Pérez')).toHaveValue('Cambio al vuelo')
  })

  test('manual page break pushes a section to a new page, and density is applied', async ({ page }) => {
    await openEditorWithSample(page)
    const pages = page.locator('.resume-page-wrapper')
    await expect(pages).toHaveCount(1)

    await page.getByRole('button', { name: 'Maquetación' }).click()
    await page.getByRole('checkbox', { name: 'Educación' }).click()
    await expect(pages).toHaveCount(2)

    await page.getByRole('slider').focus()
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft')
    await expect(page.getByText('70%')).toBeVisible()
    await expect(page.locator('.resume-page-export div[style*="--spacing"]').first()).toBeAttached()
  })

  test('the review dialog has an ATS tab with a score', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Revisar' }).click()
    await page.getByRole('tab', { name: 'Compatibilidad ATS' }).click()
    await expect(page.getByText('Orden de lectura')).toBeVisible()
    await expect(page.getByRole('dialog').getByText(/^(Alta|Media|Baja)$/)).toBeVisible()
  })

  test('the completeness meter lists gaps and jumps to them', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: /% completo/ }).click()
    await expect(page.getByText('Te falta')).toBeVisible()
    await page.getByRole('button', { name: 'Teléfono' }).click()
    await expect(page.locator('#acc-personal')).toHaveAttribute('data-state', 'open')
  })

  test('tailoring to a job shows missing keywords and can add one as a skill', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Adaptar' }).click()
    await page.getByRole('dialog').getByRole('textbox').first().fill('Buscamos experiencia en Kubernetes, Terraform y observabilidad.')
    await expect(page.getByText('Te faltan')).toBeVisible()
    await page.getByRole('button', { name: 'Kubernetes' }).click()
    await expect(page.getByText('Ya los tienes')).toBeVisible()
  })

  test('creates a cover letter draft from a posting', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Adaptar' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').first().fill('Buscamos persona para gestión de proyectos y análisis de datos.')
    await dialog.getByPlaceholder('Empresa').fill('Initech')
    await dialog.getByPlaceholder('Puesto').fill('Responsable de proyectos')
    await dialog.getByRole('button', { name: 'Crear borrador de carta' }).click()

    await expect(page.getByText('Borrador creado')).toBeVisible()
    await expect.poll(() => inputValues(page)).toEqual(expect.arrayContaining(['Initech', 'Candidatura al puesto de Responsable de proyectos']))
  })

  test('opens version history and the document menu entries', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Mi CV' }).click()
    await expect(page.getByRole('menuitem', { name: 'Importar desde PDF, Word o LinkedIn' })).toBeVisible()
    await page.getByRole('menuitem', { name: 'Historial de versiones' }).click()
    await expect(page.getByRole('dialog')).toContainText('Historial de versiones')
  })

  test('compares a previous version with the current CV', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByPlaceholder('Juan Pérez').fill('Persona de Prueba')
    await waitForSnapshot(page)

    await page.getByRole('button', { name: 'Mi CV' }).click()
    await page.getByRole('menuitem', { name: 'Historial de versiones' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /Ver cambios/ }).first().click()

    await expect(dialog.getByRole('heading', { name: 'Comparar versiones' })).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Datos personales' })).toBeVisible()
    await expect(dialog.locator('ins').filter({ hasText: 'Persona de Prueba' })).toBeVisible()

    await dialog.getByRole('button', { name: 'Volver al historial' }).click()
    await expect(dialog.getByRole('heading', { name: 'Historial de versiones' })).toBeVisible()
  })

  test('changing template crossfades without errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Plantilla' }).click()
    await page.getByRole('button', { name: /Minimal/ }).first().click()
    await expect(page.locator('.resume-page').first()).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('section order and templates', () => {
  test('your own sections can be moved among the built-in ones', async ({ page }) => {
    await page.goto('/editor')
    // The JSON Resume fixture carries a "Volunteering"-style custom section.
    await page.locator('input[type=file][accept*="json"]').setInputFiles(fixture('jsonresume-volunteer.json'))
    await expect(page.getByText('importado')).toBeVisible()

    const pageText = () => page.locator('.resume-page').first().innerText()
    const order = async () => {
      const text = await pageText()
      return { custom: text.indexOf('Voluntariado'), experience: text.indexOf('Experiencia'), education: text.indexOf('Educación') }
    }
    // By default (as before) the user's sections come last.
    const before = await order()
    expect(before.custom).toBeGreaterThan(before.education)

    const row = page.locator('[data-slot=accordion-item]').filter({ hasText: 'Otras secciones' })
    for (let i = 0; i < 6; i++) await row.getByRole('button', { name: 'Mover sección arriba' }).click({ force: true })

    const after = await order()
    expect(after.custom).toBeLessThan(after.experience)
  })

  for (const [id, name] of [['nordic', 'Nórdico'], ['impact', 'Impacto'], ['soft-sidebar', 'Barra suave'], ['cards', 'Tarjetas']] as const) {
    test(`new template "${name}" renders a CV and a letter`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))

      await openEditorWithSample(page)
      await page.getByRole('button', { name: 'Plantilla' }).click()
      await page.getByRole('button', { name: new RegExp(name) }).first().click()
      await expect(page.locator('.resume-page').first()).toContainText(/[A-Za-zÁÉÍÓÚ]{3,}/)
      const experience = await page.locator('.resume-page').first().innerText()
      expect(experience.length).toBeGreaterThan(100)

      await page.goto('/templates')
      await page.getByRole('radio', { name: /Vista real|Con tus datos/ }).click()
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible()
      expect(errors, id).toEqual([])
    })
  }
})
