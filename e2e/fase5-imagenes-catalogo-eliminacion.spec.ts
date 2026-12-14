import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.PWA_AUDIT_ARTIFACT_DIR ?? path.resolve(process.cwd(), 'test-results', 'artifacts');
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

test.describe('Auditoría QA iOS — Fase 5 (Imágenes estilo Hevy, 108 Ejercicios y Eliminación en Entreno/Rutina/Historial)', () => {
  test('valida catálogo de 108 ejercicios, imágenes + mapa muscular y eliminación completa offline', async ({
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

    // 1. Verificar 108 ejercicios base y búsqueda de ejercicios nuevos
    await expect(page.getByText('108 disponibles · 0 propios')).toBeVisible();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase5_catalogo_thumbs_ios.png'),
      fullPage: false
    });

    const searchInput = page.getByTestId('search-exercises-input');
    await searchInput.fill('arnold');
    await expect(page.getByText('Press Arnold con Mancuernas')).toBeVisible();

    // Abrir ejercicio para ver imagen antropomórfica real con músculos en rojo y mapa muscular
    await page.getByText('Press Arnold con Mancuernas').click();
    await expect(page.getByTestId('exercise-illustration-hero')).toBeVisible();
    const heroImg = page.getByTestId('exercise-illustration-img');
    await expect(heroImg).toBeVisible();
    await expect
      .poll(async () =>
        heroImg.evaluate((el) => {
          const img = el as HTMLImageElement;
          return img.complete && img.naturalWidth > 100;
        })
      )
      .toBe(true);
    await expect(page.getByText('Técnica:')).toBeVisible();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase5_ejercicio_ilustracion_ios.png'),
      fullPage: false
    });

    await page.getByTestId('visual-tab-muscles').click();
    await expect(page.getByTestId('exercise-muscle-map')).toBeVisible();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase5_ejercicio_mapa_muscular_ios.png'),
      fullPage: false
    });

    const overflowModal = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowModal).toBe(false);

    await page.getByRole('button', { name: 'Cerrar ventana' }).click();
    await searchInput.fill('');

    // Comprobar otros ejercicios nuevos añadidos
    await searchInput.fill('pec deck');
    await expect(page.getByText('Aperturas en Máquina (Pec Deck)')).toBeVisible();
    await searchInput.fill('pallof');
    await expect(page.getByText('Press Pallof en Polea (Anti-Rotación)')).toBeVisible();
    await searchInput.fill('');

    // 2. Crear una rutina con 2 ejercicios, editarla para verificar botón de eliminación de rutina
    await page.getByTestId('nav-entrenar').click();
    await page.getByTestId('btn-new-routine').click();
    await page.getByTestId('routine-name-input').fill('Rutina Prueba Borrado');
    await page.getByTestId('routine-add-exercises-btn').click();
    await page.getByTestId('picker-search-input').fill('press de banca con barra');
    await page.getByTestId('picker-item-ex_press_banca_barra').click();
    await page.getByTestId('picker-search-input').fill('arnold');
    await page.getByTestId('picker-item-ex_press_arnold').click();
    await page.getByTestId('picker-confirm-btn').click();
    await page.getByTestId('routine-save-btn').click();

    await expect(page.getByText('Rutina Prueba Borrado')).toBeVisible();

    // Editar rutina -> comprobar botón Eliminar rutina (>= 44px) y volver a cerrarlo sin borrarla aún
    await page.getByRole('button', { name: 'Editar rutina Rutina Prueba Borrado' }).click();
    const deleteRoutineBtn = page.getByTestId('routine-editor-delete-btn');
    await expect(deleteRoutineBtn).toBeVisible();
    const deleteRoutineBox = await deleteRoutineBtn.boundingBox();
    expect(deleteRoutineBox!.height).toBeGreaterThanOrEqual(44);
    await page.getByRole('button', { name: 'Cancelar edición de rutina' }).click();

    // 3. Iniciar entrenamiento desde la rutina
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByTestId('btn-unlink-routine')).toBeVisible();

    // Tocar cabecera del primer ejercicio -> abre modal con ilustración estilo Hevy
    await page.getByTestId('workout-block-0-open-exercise').click();
    await expect(page.getByTestId('exercise-illustration-hero')).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar ventana' }).click();

    // Desvincular rutina del entrenamiento activo -> pasa a libre sin perder ejercicios
    await page.getByTestId('btn-unlink-routine').click();
    await expect(page.getByTestId('btn-unlink-routine')).toBeHidden();
    await expect(page.getByTestId('workout-block-0')).toBeVisible();

    // Activar modo rápido "Quitar serie" en bloque 0 y eliminar la 3ª serie (de 3 a 2)
    await page.getByTestId('block-0-toggle-delete-sets').click();
    await expect(page.getByTestId('set-inline-delete-2')).toBeVisible();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase5_entreno_quitar_series_ios.png'),
      fullPage: false
    });

    await page.getByTestId('set-inline-delete-2').click();
    await page.getByTestId('block-0-toggle-delete-sets').click(); // Salir de modo borrado

    // Eliminar la 2ª serie usando el selector de tipo de serie (SetTypePickerSheet)
    const block0 = page.getByTestId('workout-block-0');
    await block0.getByTestId('set-type-btn-1').click();
    await page.getByTestId('delete-set-btn').click();
    await expect(block0.getByTestId('set-row-1')).toBeHidden();

    // Añadir 1 serie para finalizar con 2 series (80x10 y 90x5)
    await block0.getByTestId('block-0-add-set').click();
    await block0.getByTestId('set-0-kg').fill('80');
    await block0.getByTestId('set-0-reps').fill('10');
    await block0.getByTestId('set-complete-btn-0').click();
    await page.getByTestId('rest-skip-btn').click();

    await block0.getByTestId('set-1-kg').fill('90');
    await block0.getByTestId('set-1-reps').fill('5');
    await block0.getByTestId('set-complete-btn-1').click();
    await page.getByTestId('rest-skip-btn').click();

    // Quitar el segundo ejercicio (Press Arnold) con confirmación en 2 pasos
    await page.getByTestId('block-1-remove-btn').click();
    await expect(page.getByTestId('block-1-remove-btn')).toHaveText('Quitar');
    await page.getByTestId('block-1-remove-btn').click();
    await expect(page.getByTestId('workout-block-1')).toBeHidden();

    // Recarga completa a mitad de sesión -> verificar persistencia de eliminaciones
    await page.reload();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('1250 kg'); // 800 + 450
    await expect(page.getByTestId('workout-live-sets')).toHaveText('2');
    await expect(page.getByTestId('workout-block-1')).toBeHidden();

    // Finalizar entrenamiento
    await page.getByTestId('btn-finish-workout').click();
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // También probar eliminar la rutina directamente desde RoutineEditorModal
    await page.getByRole('button', { name: 'Editar rutina Rutina Prueba Borrado' }).click();
    await page.getByTestId('routine-editor-delete-btn').click();
    await page.getByTestId('routine-editor-delete-btn').click();
    await expect(page.getByText('0 rutinas guardadas')).toBeVisible();

    // 4. Ir a Historial, editar entreno y eliminar 1 serie guardada -> recalcula volumen y persiste offline
    await page.getByTestId('nav-historial').click();
    await expect(page.getByText('1 entrenamiento completado')).toBeVisible();

    await page.locator('[data-testid="history-list"] article button').first().click();
    const editToggle = page.locator('[data-testid^="history-edit-toggle-"]').first();
    await editToggle.click();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase5_historial_eliminar_series_ios.png'),
      fullPage: false
    });

    // Eliminar la segunda serie (90 kg x 5 = 450 kg) -> volumen pasa de 1250 kg a 800 kg
    const secondSetDeleteBtn = page.locator('[data-testid^="history-delete-set-"]').nth(1);
    await secondSetDeleteBtn.click();
    await secondSetDeleteBtn.click();

    await expect(page.getByText('800 kg efectivos acumulados')).toBeVisible();

    // 5. Verificar en modo 100% offline tras recarga completa y ausencia de overflow
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await context.setOffline(true);
    await page.reload();

    await page.getByTestId('nav-historial').click();
    await expect(page.getByText('800 kg efectivos acumulados')).toBeVisible();

    await page.getByTestId('nav-ejercicios').click();
    await expect(page.getByText('108 disponibles · 0 propios')).toBeVisible();

    const finalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(finalOverflow).toBe(false);

    await context.setOffline(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
