import { expect, test } from '@playwright/test';

test.describe('Auditoría QA iOS — Fase 8 (Notas de Sesión por Ejercicio: Solo Siguiente Día de Rutina)', () => {
  test('muestra la nota de sesión del ejercicio solo en el siguiente día que se haga la rutina y no en los posteriores + offline', async ({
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

    // 1. Crear rutina "Empuje Notas" con Press de Banca con Barra
    await page.getByTestId('btn-new-routine').click();
    await page.getByTestId('routine-name-input').fill('Empuje Notas');
    await page.getByTestId('routine-add-exercises-btn').click();
    await page.getByTestId('picker-search-input').fill('press banca barra');
    await page.getByTestId('picker-item-ex_press_banca_barra').click();
    await page.getByTestId('picker-confirm-btn').click();
    await page.getByTestId('routine-save-btn').click();

    // 2. DÍA 1 de la rutina: escribir nota de sesión en el ejercicio
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByTestId('block-0-prev-session-note')).toBeHidden();

    const sessionNoteInput = page.getByTestId('block-0-session-note-input');
    const noteFontSize = await sessionNoteInput.evaluate((el) =>
      Number.parseFloat(window.getComputedStyle(el).fontSize)
    );
    expect(noteFontSize).toBeGreaterThanOrEqual(16);

    await sessionNoteInput.fill('Subir +2.5 kg y cuidar muñeca');
    // No debe marcar la plantilla fija de la rutina como modificada
    await expect(page.getByTestId('routine-live-status')).toHaveText('Rutina al día');

    const overflowDay1 = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowDay1).toBe(false);

    // Recarga completa a mitad de sesión -> verificar persistencia en IndexedDB
    await page.reload();
    await expect(page.getByTestId('block-0-session-note-input')).toHaveValue(
      'Subir +2.5 kg y cuidar muñeca'
    );

    // Completar 1 serie y finalizar Día 1
    await page.getByTestId('set-0-kg').fill('80');
    await page.getByTestId('set-0-reps').fill('10');
    await page.getByTestId('set-complete-btn-0').click();
    await page.getByTestId('rest-skip-btn').click();
    await page.getByTestId('btn-finish-workout').click();
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // 3. DÍA 2 (siguiente día en que se hace la rutina): SÍ se muestra el recordatorio del Día 1
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    const prevNoteBanner = page.getByTestId('block-0-prev-session-note');
    await expect(prevNoteBanner).toBeVisible();
    await expect(prevNoteBanner).toContainText('Subir +2.5 kg y cuidar muñeca');
    // El input de nota de sesión del Día 2 arranca vacío
    await expect(page.getByTestId('block-0-session-note-input')).toHaveValue('');

    // Completar 1 serie sin escribir nueva nota de sesión y finalizar Día 2
    await page.getByTestId('set-0-kg').fill('82,5');
    await page.getByTestId('set-0-reps').fill('10');
    await page.getByTestId('set-complete-btn-0').click();
    await page.getByTestId('rest-skip-btn').click();
    await page.getByTestId('btn-finish-workout').click();
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // 4. DÍA 3 (días posteriores de la rutina): YA NO se muestra la nota del Día 1
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByTestId('block-0-prev-session-note')).toBeHidden();

    // Descartar Día 3 para revisar Historial
    await page.getByTestId('btn-discard-workout').click();
    await page.getByTestId('btn-discard-workout').click();

    // 5. Verificar en Historial que el Día 1 (2º elemento en orden descendente) conserva su nota histórica
    await page.getByTestId('nav-historial').click();
    await page.locator('[data-testid="history-list"] article button').nth(1).click();
    await expect(
      page.locator('[data-testid^="history-block-session-note-"]').first()
    ).toContainText('Subir +2.5 kg y cuidar muñeca');

    // 6. Verificar modo 100% Offline tras recarga completa
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await context.setOffline(true);
    await page.reload();

    await page.getByTestId('nav-entrenar').click();
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByTestId('block-0-prev-session-note')).toBeHidden();

    const finalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(finalOverflow).toBe(false);

    await context.setOffline(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
