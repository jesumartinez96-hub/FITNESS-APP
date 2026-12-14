import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.PWA_AUDIT_ARTIFACT_DIR ?? path.resolve(process.cwd(), 'test-results', 'artifacts');
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

test.describe('Auditoría QA iOS — Fase 2 (Rutinas, Entreno Activo, 6 Tipos de Serie, Temporizador e Historial)', () => {
  test('valida creación de rutinas sin límite, 6 tipos de serie, recarga a mitad de entreno, columna Anterior, PRs y offline', async ({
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
    await expect(page.getByRole('heading', { name: 'Entrenar' })).toBeVisible();
    await expect(page.getByText('Sin límites')).toBeVisible();

    // 1. Crear rutina "Empuje A — Fuerza" con Press de Banca con Barra
    await page.getByTestId('btn-new-routine').click();
    await page.getByTestId('routine-name-input').fill('Empuje A — Fuerza');
    await page.getByTestId('routine-add-exercises-btn').click();
    await page.getByTestId('picker-search-input').fill('press de banca con barra');
    await page.getByTestId('picker-item-ex_press_banca_barra').click();
    await page.getByTestId('picker-confirm-btn').click();
    await page.getByTestId('routine-save-btn').click();

    await expect(page.getByText('Empuje A — Fuerza')).toBeVisible();
    await expect(page.getByText('1 rutina guardada · Sin límites')).toBeVisible();

    // Captura visual 1 de Fase 2: Hub de entrenamiento con rutina creada
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase2_rutinas_ios.png'),
      fullPage: false
    });

    // 2. Iniciar entrenamiento desde la rutina
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByText('Pantalla activa: Sí')).toBeVisible();

    // Comprobar ergonomía táctil: 0 scroll horizontal e inputs >= 16px
    const overflowActive = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowActive).toBe(false);

    const activeInputsFontSizes = await page
      .locator('input, select, textarea')
      .evaluateAll((els) =>
        els.map((el) => Number.parseFloat(window.getComputedStyle(el).fontSize))
      );
    for (const fs of activeInputsFontSizes) {
      expect(fs).toBeGreaterThanOrEqual(16);
    }

    // 3. Registrar los 6 tipos de serie en una misma sesión:
    // Serie 0 -> Calentamiento (C): 50 kg x 10 (no debe sumar al volumen efectivo)
    await page.getByTestId('set-type-btn-0').click();
    await page.getByTestId('select-set-type-warmup').click();
    await page.getByTestId('set-0-kg').fill('50');
    await page.getByTestId('set-0-reps').fill('10');
    await page.getByTestId('set-complete-btn-0').click();

    // El temporizador de descanso debe arrancar automáticamente al marcar ✓
    await expect(page.getByTestId('rest-timer-bar')).toBeVisible();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('0 kg');
    await expect(page.getByTestId('workout-live-sets')).toHaveText('0');

    // Probar controles táctiles del temporizador (+15s y -15s >= 44px)
    const plus15Box = await page.getByTestId('rest-plus-15').boundingBox();
    expect(plus15Box!.height).toBeGreaterThanOrEqual(44);
    await page.getByTestId('rest-plus-15').click();
    await page.getByTestId('rest-minus-15').click();

    // Serie 1 -> Normal con coma decimal española iOS ("82,5" kg x 8 = 660 kg)
    await page.getByTestId('set-1-kg').fill('82,5');
    await page.getByTestId('set-1-reps').fill('8');
    await page.getByTestId('set-complete-btn-1').click();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('660 kg');
    await expect(page.getByTestId('workout-live-sets')).toHaveText('1');

    // Serie 2 -> Rest-Pause (RP): 80 kg x 10 + 4 + 3 (= 1360 kg -> total 2020 kg)
    await page.getByTestId('set-type-btn-2').click();
    await page.getByTestId('select-set-type-rest_pause').click();
    await page.getByTestId('set-2-kg').fill('80');
    await page.getByTestId('set-2-reps').fill('10');
    await page.getByTestId('set-2-mini-0').fill('4');
    await page.getByTestId('set-2-add-mini').click();
    await page.getByTestId('set-2-mini-1').fill('3');
    await page.getByTestId('set-complete-btn-2').click();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('2020 kg');

    // Serie 3 -> Dropset (D): 70x10 + 55x10 (= 1250 kg -> total 3270 kg)
    await page.getByTestId('block-0-add-set').click();
    await page.getByTestId('set-type-btn-3').click();
    await page.getByTestId('select-set-type-dropset').click();
    await page.getByTestId('set-3-drop-0-kg').fill('70');
    await page.getByTestId('set-3-drop-0-reps').fill('10');
    await page.getByTestId('set-3-drop-1-kg').fill('55');
    await page.getByTestId('set-3-drop-1-reps').fill('10');
    await page.getByTestId('set-complete-btn-3').click();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('3270 kg');

    // Serie 4 -> Myo-Reps (MYO): 50 kg x 15 + 5 (= 1000 kg -> total 4270 kg)
    await page.getByTestId('block-0-add-set').click();
    await page.getByTestId('set-type-btn-4').click();
    await page.getByTestId('select-set-type-myo_reps').click();
    await page.getByTestId('set-4-kg').fill('50');
    await page.getByTestId('set-4-reps').fill('15');
    await page.getByTestId('set-4-mini-0').fill('5');
    await page.getByTestId('set-complete-btn-4').click();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('4270 kg');

    // Serie 5 -> Fallo (F): 85 kg x 6 (= 510 kg -> total 4780 kg, 5 series efectivas)
    await page.getByTestId('block-0-add-set').click();
    await page.getByTestId('set-type-btn-5').click();
    await page.getByTestId('select-set-type-failure').click();
    await page.getByTestId('set-5-kg').fill('85');
    await page.getByTestId('set-5-reps').fill('6');
    await page.getByTestId('set-complete-btn-5').click();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('4780 kg');
    await expect(page.getByTestId('workout-live-sets')).toHaveText('5');

    // Comprobar de nuevo 0 scroll horizontal con Dropset, RP, MYO y barra de descanso visibles
    const overflowWithSpecialSets = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowWithSpecialSets).toBe(false);

    // Captura visual 2 de Fase 2: Entrenamiento activo con series especiales y barra de descanso
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase2_entreno_activo_ios.png'),
      fullPage: false
    });

    // 4. Persistencia real a mitad del entrenamiento tras recarga completa de Safari
    await page.reload();
    await expect(page.getByTestId('workout-live-volume')).toHaveText('4780 kg');
    await expect(page.getByTestId('workout-live-sets')).toHaveText('5');
    await expect(page.getByTestId('rest-timer-bar')).toBeVisible();

    // Finalizar primer entrenamiento
    await page.getByTestId('btn-finish-workout').click();
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // 5. Iniciar 2ª sesión desde la misma rutina: verificar columna "Anterior" y batir PR
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await expect(page.getByText('50 kg × 10')).toBeVisible();
    await expect(page.getByText('82.5 kg × 8')).toBeVisible();
    await expect(page.getByText('80 kg × 10+4+3')).toBeVisible();

    // Captura visual 3 de Fase 2: Referencia "Anterior" cargada en tiempo real
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase2_anterior_ios.png'),
      fullPage: false
    });

    // Registrar nuevo récord en la serie 0: 95 kg x 8 (supera peso 85 y 1RM previo)
    await page.getByTestId('set-0-kg').fill('95');
    await page.getByTestId('set-0-reps').fill('8');
    await page.getByTestId('set-complete-btn-0').click();
    await page.getByTestId('rest-skip-btn').click();
    await page.getByTestId('btn-finish-workout').click();

    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // 6. Revisar Historial con insignias PR y probar funcionamiento 100% Offline
    await page.getByTestId('nav-historial').click();
    await expect(
      page.getByText('2 entrenamientos completados')
    ).toBeVisible();

    // Desplegar el entrenamiento más reciente para ver sus insignias PR
    await page.locator('[data-testid="history-list"] article button').first().click();
    await expect(page.getByText('PR Peso')).toBeVisible();
    await expect(page.getByText('PR 1RM')).toBeVisible();

    // Captura visual 4 de Fase 2: Historial con detalle e insignias PR
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase2_historial_ios.png'),
      fullPage: false
    });

    // Modo 100% Offline
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await context.setOffline(true);
    await page.reload();
    await page.getByTestId('nav-historial').click();
    await expect(
      page.getByText('2 entrenamientos completados')
    ).toBeVisible();
    await context.setOffline(false);

    // 7. Consola 100% limpia
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
