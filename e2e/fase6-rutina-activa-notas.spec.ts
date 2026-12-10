import { expect, test } from '@playwright/test';

test.describe('Auditoría QA iOS — Fase 6 (Reemplazar y Reordenar en Rutina Activa, Notas de Sesión y Actualizar Rutina en Vivo)', () => {
  test('valida reemplazo, reordenación, notas de sesión, sincronización permanente de rutina, recarga y modo 100% offline', async ({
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

    // 1. Crear rutina "Torso A" con 2 ejercicios: Press de Banca con Barra y Remo con Barra
    await page.getByTestId('btn-new-routine').click();
    await page.getByTestId('routine-name-input').fill('Torso A');
    await page.getByTestId('routine-add-exercises-btn').click();
    await page.getByTestId('picker-search-input').fill('press de banca con barra');
    await page.getByTestId('picker-item-ex_press_banca_barra').click();
    await page.getByTestId('picker-search-input').fill('remo con barra');
    await page.getByTestId('picker-item-ex_remo_con_barra').click();
    await page.getByTestId('picker-confirm-btn').click();
    await page.getByTestId('routine-save-btn').click();

    await expect(page.getByText('Torso A')).toBeVisible();

    // 2. Iniciar rutina y comprobar estado inicial sincronizado
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByTestId('routine-live-status')).toHaveText('Rutina al día');
    await expect(page.getByTestId('btn-update-routine-live')).toBeDisabled();

    // Verificar ergonomía táctil iOS (>= 16px en inputs/textareas, >= 44x44px en botones nuevos, 0 overflow horizontal)
    const controlsFontSizes = await page
      .locator('input:visible, select:visible, textarea:visible')
      .evaluateAll((els) =>
        els.map((el) => Number.parseFloat(window.getComputedStyle(el).fontSize))
      );
    for (const fs of controlsFontSizes) {
      expect(fs).toBeGreaterThanOrEqual(16);
    }

    for (const testId of [
      'block-0-replace-btn',
      'block-0-move-up',
      'block-0-move-down',
      'btn-update-routine-live'
    ]) {
      const box = await page.getByTestId(testId).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }

    const overflowActive = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowActive).toBe(false);

    // 3. Escribir notas de sesión
    const sessionNotes = page.getByTestId('workout-session-notes');
    await sessionNotes.fill('Gran energía hoy, hombro sin molestias');

    // 4. Reemplazar bloque 0 (Press de Banca con Barra -> Press Inclinado en Multipower)
    await page.getByTestId('block-0-replace-btn').click();
    await expect(page.getByTestId('picker-item-ex_press_banca_barra')).toBeDisabled();
    await page.getByTestId('picker-search-input').fill('inclinado en multipower');
    await page.getByTestId('picker-item-ex_press_inclinado_multipower').click();
    await page.getByTestId('picker-confirm-btn').click();

    await expect(page.getByTestId('workout-block-0')).toContainText(
      'Press Inclinado en Multipower'
    );

    // 5. Reordenar ejercicios: bajar bloque 0 -> Remo con Barra pasa a bloque 0 y Press Inclinado a bloque 1
    await page.getByTestId('block-0-move-down').click();
    await expect(page.getByTestId('workout-block-0')).toContainText('Remo con Barra');
    await expect(page.getByTestId('workout-block-1')).toContainText(
      'Press Inclinado en Multipower'
    );

    // 6. Actualizar permanentemente la rutina original en vivo
    await expect(page.getByTestId('routine-live-status')).toHaveText('Cambios en vivo');
    await expect(page.getByTestId('btn-update-routine-live')).toBeEnabled();
    await page.getByTestId('btn-update-routine-live').click();

    await expect(page.getByTestId('workout-success-notice')).toContainText(
      'actualizada permanentemente'
    );
    await expect(page.getByTestId('routine-live-status')).toHaveText('Rutina al día');

    // 7. Persistencia real tras recarga completa a mitad de sesión
    await page.reload();
    await expect(page.getByTestId('workout-session-notes')).toHaveValue(
      'Gran energía hoy, hombro sin molestias'
    );
    await expect(page.getByTestId('workout-block-0')).toContainText('Remo con Barra');
    await expect(page.getByTestId('workout-block-1')).toContainText(
      'Press Inclinado en Multipower'
    );

    // 8. Completar 1 serie en cada bloque y finalizar entrenamiento
    const block0 = page.getByTestId('workout-block-0');
    await block0.getByTestId('set-0-kg').fill('75');
    await block0.getByTestId('set-0-reps').fill('10');
    await block0.getByTestId('set-complete-btn-0').click();
    await page.getByTestId('rest-skip-btn').click();

    const block1 = page.getByTestId('workout-block-1');
    await block1.getByTestId('set-0-kg').fill('60');
    await block1.getByTestId('set-0-reps').fill('12');
    await block1.getByTestId('set-complete-btn-0').click();
    await page.getByTestId('rest-skip-btn').click();

    await page.getByTestId('btn-finish-workout').click();

    // Verificar nota de sesión en la tarjeta de resumen y rutina original actualizada permanentemente
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();
    await expect(page.getByTestId('completed-summary-session-notes')).toContainText(
      'Gran energía hoy, hombro sin molestias'
    );
    await expect(page.getByTestId('routines-list')).toContainText(
      'Remo con Barra · Press Inclinado en Multipower'
    );

    // 9. Verificar nota de sesión en Historial y editarla
    await page.getByTestId('nav-historial').click();
    await expect(
      page.locator('[data-testid^="history-session-notes-preview-"]').first()
    ).toContainText('Gran energía hoy, hombro sin molestias');

    await page.locator('[data-testid="history-list"] article button').first().click();
    await expect(
      page.locator('[data-testid^="history-session-notes-"]').first()
    ).toContainText('Gran energía hoy, hombro sin molestias');

    await page.locator('[data-testid^="history-edit-toggle-"]').first().click();
    const editNotesInput = page
      .locator('[data-testid^="history-edit-notes-input-"]')
      .first();
    const editNotesFontSize = await editNotesInput.evaluate((el) =>
      Number.parseFloat(window.getComputedStyle(el).fontSize)
    );
    expect(editNotesFontSize).toBeGreaterThanOrEqual(16);

    await editNotesInput.fill('Gran energía hoy + 15 min cinta');
    await page.locator('[data-testid^="history-save-notes-btn-"]').first().click();
    await page.locator('[data-testid^="history-edit-toggle-"]').first().click();
    await expect(
      page.locator('[data-testid^="history-session-notes-"]').first()
    ).toContainText('Gran energía hoy + 15 min cinta');

    // 10. Verificar persistencia 100% offline y que al iniciar de nuevo la rutina conserva el orden y ejercicio reemplazado
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await context.setOffline(true);
    await page.reload();

    await page.getByTestId('nav-entrenar').click();
    await expect(page.getByTestId('routines-list')).toContainText(
      'Remo con Barra · Press Inclinado en Multipower'
    );
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByTestId('workout-block-0')).toContainText('Remo con Barra');
    await expect(page.getByTestId('workout-block-1')).toContainText(
      'Press Inclinado en Multipower'
    );

    const finalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(finalOverflow).toBe(false);

    await context.setOffline(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
