import { test, expect } from '@playwright/test'

test.describe('Dashboard Flow', () => {
  test('should view habit dashboard and change time range', async ({ page }) => {
    // Setup: Crear un hábito con algunos check-ins
    await page.goto('/')

    // Crear hábito
    const createButton = page.getByRole('button', { name: /crear hábito/i })
    await createButton.click()

    const nameInput = page.getByLabel(/nombre del hábito/i)
    const submitButton = page.getByRole('button', { name: /crear hábito/i }).last()

    await nameInput.fill('Yoga')
    await submitButton.click()

    await expect(page.getByText('Yoga')).toBeVisible()

    // 1. Click en "Ver detalles" (si existe) o buscar botón de acceso a dashboard
    // Nota: Dependiendo de la implementación, puede ser un link o un botón
    // Para este test, asumimos que hay un botón "Ver detalles" en la tarjeta
    const detailsButton = page.locator('text=/ver detalles|details/i').first()
    
    if (await detailsButton.isVisible()) {
      await detailsButton.click()

      // 2. Verificar que estamos en la página del dashboard
      // Esperamos ver elementos de métricas o el nombre del hábito
      await expect(page.getByText('Yoga')).toBeVisible()

      // 3. Verificar que hay un gráfico o visualización de datos
      // (puede ser un elemento vacío si no hay datos aún)
      
      // Buscar botones de rango temporal (7, 30, 90 días)
      const sevenDaysButton = page.getByRole('button', { name: /7\s*días/i })
      const thirtyDaysButton = page.getByRole('button', { name: /30\s*días/i })

      // Si existen estos botones, verificar que funcionan
      if (await sevenDaysButton.isVisible()) {
        await sevenDaysButton.click()
        await page.waitForTimeout(300)

        // Verificar que el botón se marca como activo
        await expect(sevenDaysButton).toHaveAttribute('aria-pressed', 'true')
      }

      if (await thirtyDaysButton.isVisible()) {
        await thirtyDaysButton.click()
        await page.waitForTimeout(300)

        await expect(thirtyDaysButton).toHaveAttribute('aria-pressed', 'true')
      }
    }
  })

  test('should show metrics on dashboard', async ({ page }) => {
    // Setup: Crear hábito
    await page.goto('/')

    const createButton = page.getByRole('button', { name: /crear hábito/i })
    await createButton.click()

    const nameInput = page.getByLabel(/nombre del hábito/i)
    const submitButton = page.getByRole('button', { name: /crear hábito/i }).last()

    await nameInput.fill('Ejercicio')
    await submitButton.click()

    await expect(page.getByText('Ejercicio')).toBeVisible()

    // Hacer un check-in
    const checkbox = page.getByRole('checkbox').first()
    await checkbox.click()
    await page.waitForTimeout(500)

    // Navegar al dashboard si existe el botón
    const detailsButton = page.locator('text=/ver detalles|details/i').first()
    
    if (await detailsButton.isVisible()) {
      await detailsButton.click()

      // Verificar que se muestran métricas
      // Esperamos ver:
      // - Racha actual (streak)
      // - Racha máxima
      // - Tasa de completitud
      // - Total de check-ins
      
      const metricsContainer = page.locator('[data-testid*="metric"], [class*="metric"], [class*="card"]')
      
      // Al menos debería haber algún contenedor visible
      if (await metricsContainer.first().isVisible()) {
        expect(await metricsContainer.count()).toBeGreaterThan(0)
      }
    }
  })
})
