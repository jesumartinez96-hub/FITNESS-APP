import { expect, test } from '@playwright/test';

test.describe('Auditoría QA iOS — Fase 7 (Buscador Predictivo, Difuso, Sinónimos y Autocompletado)', () => {
  test('valida búsqueda predictiva sin nombre exacto en Catálogo, Selector y Progreso + modo 100% offline', async ({
    page,
    context
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/');
    await page.getByTestId('nav-ejercicios').click();

    const searchInput = page.getByTestId('search-exercises-input');

    // 1. Prefijos predictivos por palabra ("el lat" -> Elevaciones Laterales)
    await searchInput.fill('el lat');
    await expect(
      page.getByText('Elevaciones Laterales con Mancuernas')
    ).toBeVisible();

    // 2. Orden libre + errata ortográfica ("mancuerna vanca" y "multipover inclinado")
    await searchInput.fill('mancuerna vanca');
    await expect(page.getByText('Press de Banca con Mancuernas')).toBeVisible();

    await searchInput.fill('multipover inclinado');
    await expect(
      page.getByText('Press Inclinado en Multipower (Smith)')
    ).toBeVisible();

    // 3. Sinónimos comunes ("pajaros maquina" y "rdl")
    await searchInput.fill('pajaros maquina');
    await expect(
      page.getByText('Aperturas Posteriores en Máquina (Peck Deck Inverso)')
    ).toBeVisible();

    await searchInput.fill('rdl');
    await expect(page.getByText('Peso Muerto Rumano con Barra')).toBeVisible();

    // 4. Autocompletado con chip predictivo táctil >= 44px ("press inc" -> "+ inclinado")
    await searchInput.fill('press inc');
    const chipInclinado = page.getByTestId('predictive-chip-inclinado');
    await expect(chipInclinado).toBeVisible();
    const chipBox = await chipInclinado.boundingBox();
    expect(chipBox).not.toBeNull();
    expect(chipBox!.height).toBeGreaterThanOrEqual(44);

    await chipInclinado.click();
    await expect(searchInput).toHaveValue('press inclinado');
    await expect(page.getByText('Press Inclinado con Mancuernas')).toBeVisible();

    const overflowCatalog = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowCatalog).toBe(false);

    // 5. Buscador predictivo dentro de ExercisePickerModal (Entrenar -> libre -> Añadir ejercicio)
    await page.getByTestId('nav-entrenar').click();
    await page.getByTestId('btn-start-free-workout').click();
    await page.getByTestId('btn-add-workout-exercise').click();

    const pickerSearch = page.getByTestId('picker-search-input');
    const pickerFontSize = await pickerSearch.evaluate((el) =>
      Number.parseFloat(window.getComputedStyle(el).fontSize)
    );
    expect(pickerFontSize).toBeGreaterThanOrEqual(16);

    await pickerSearch.fill('remo 1 mano');
    await expect(
      page.getByTestId('picker-item-ex_remo_unilateral_polea')
    ).toBeVisible();
    await page.getByTestId('picker-item-ex_remo_unilateral_polea').click();
    await page.getByTestId('picker-confirm-btn').click();
    await expect(page.getByTestId('workout-block-0')).toContainText(
      'Remo Unilateral en Polea Baja'
    );

    // Descartar entreno libre
    await page.getByTestId('btn-discard-workout').click();
    await page.getByTestId('btn-discard-workout').click();

    // 6. Buscador predictivo en pestaña Progreso (analytics-exercise-search >= 16px)
    await page.getByTestId('nav-progreso').click();
    const analyticsSearch = page.getByTestId('analytics-exercise-search');
    const analyticsFontSize = await analyticsSearch.evaluate((el) =>
      Number.parseFloat(window.getComputedStyle(el).fontSize)
    );
    expect(analyticsFontSize).toBeGreaterThanOrEqual(16);

    await analyticsSearch.fill('smith gemelo');
    await expect(page.getByTestId('analytics-exercise-select')).toHaveValue(
      'ex_gemelos_multipower'
    );

    // 7. Modo 100% Offline tras recarga completa
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await context.setOffline(true);
    await page.reload();

    await page.getByTestId('nav-ejercicios').click();
    await page.getByTestId('search-exercises-input').fill('rompecraneos');
    await expect(page.getByText('Press Francés con Barra Z')).toBeVisible();

    const finalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(finalOverflow).toBe(false);

    await context.setOffline(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
