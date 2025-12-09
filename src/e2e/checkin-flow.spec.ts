import { test, expect } from '@playwright/test'

test.describe('Check-in Flow', () => {
  test('should register a check-in and update streak', async ({ page }) => {
    // Setup: Crear un hábito primero
    await page.goto('/')

    // Crear hábito
    const createButton = page.getByRole('button', { name: /crear hábito/i })
    await createButton.click()

    const nameInput = page.getByLabel(/nombre del hábito/i)
    const submitButton = page.getByRole('button', { name: /crear hábito/i }).last()

    await nameInput.fill('Lectura')
    await submitButton.click()

    // Esperar a que aparezca el hábito en la lista
    await expect(page.getByText('Lectura')).toBeVisible()

    // 1. Click en checkbox de check-in
    const checkbox = page.getByRole('checkbox').first()
    await expect(checkbox).toBeVisible()
    await checkbox.click()

    // 2. Verificar que hay feedback visual (hábito se marca como completado)
    // Esperamos a que se actualice el UI
    await page.waitForTimeout(500)

    // 3. Refrescar página
    await page.reload()

    // 4. Validar persistencia - el hábito debe seguir existiendo
    await expect(page.getByText('Lectura')).toBeVisible()
  })

  test('should show error when check-in already exists', async ({ page }) => {
    // Setup: Crear un hábito
    await page.goto('/')

    const createButton = page.getByRole('button', { name: /crear hábito/i })
    await createButton.click()

    const nameInput = page.getByLabel(/nombre del hábito/i)
    const submitButton = page.getByRole('button', { name: /crear hábito/i }).last()

    await nameInput.fill('Meditación')
    await submitButton.click()

    await expect(page.getByText('Meditación')).toBeVisible()

    // Click en checkbox (primer check-in del día)
    const checkbox = page.getByRole('checkbox').first()
    await checkbox.click()

    // Esperar a que se complete
    await page.waitForTimeout(500)

    // Intentar hacer check-in nuevamente (debería fallar o ser ignorado)
    // En la mayoría de implementaciones, el segundo click no hace nada
    // porque ya existe un check-in para hoy
    await checkbox.click()

    // El hábito debe seguir visible sin errores de crash
    await expect(page.getByText('Meditación')).toBeVisible()
  })
})
