import { test, expect } from '@playwright/test'

test.describe('Create Habit Flow', () => {
  test('should create a new habit successfully', async ({ page }) => {
    // 1. Abrir app
    await page.goto('/')

    // Verificar que la página carga con el título
    await expect(page.getByRole('heading', { name: /mis hábitos/i })).toBeVisible()

    // 2. Click en "Crear Hábito"
    const createButton = page.getByRole('button', { name: /crear hábito/i })
    await expect(createButton).toBeVisible()
    await createButton.click()

    // 3. Verificar que el dialog se abre
    const dialogTitle = page.getByRole('heading', { name: /crear nuevo hábito/i })
    await expect(dialogTitle).toBeVisible()

    // 4. Llenar formulario
    const nameInput = page.getByLabel(/nombre del hábito/i)
    const frequencyRadio = page.getByRole('radio', { name: /diariamente/i })
    const submitButton = page.getByRole('button', { name: /crear hábito/i }).last()

    await nameInput.fill('Ejercicio')
    await frequencyRadio.check()
    
    // 5. Submit
    await submitButton.click()

    // 6. Verificar que el hábito aparece en la lista
    await expect(page.getByText('Ejercicio')).toBeVisible()
    await expect(page.getByText(/diario/i)).toBeVisible()
  })

  test('should show validation error for empty name', async ({ page }) => {
    await page.goto('/')

    const createButton = page.getByRole('button', { name: /crear hábito/i })
    await createButton.click()

    // Intentar submit sin llenar nombre
    const submitButton = page.getByRole('button', { name: /crear hábito/i }).last()
    await submitButton.click()

    // No debería cerrar el dialog si hay validación
    const dialogTitle = page.getByRole('heading', { name: /crear nuevo hábito/i })
    await expect(dialogTitle).toBeVisible()
  })
})

