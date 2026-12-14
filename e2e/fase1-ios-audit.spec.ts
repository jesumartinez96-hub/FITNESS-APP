import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.PWA_AUDIT_ARTIFACT_DIR ?? path.resolve(process.cwd(), 'test-results', 'artifacts');
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

test.describe('Auditoría QA iOS — Fase 1 (WebKit 390x844)', () => {
  test('supera ergonomía táctil, consola limpia, persistencia IndexedDB tras recarga y modo 100% offline', async ({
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

    // 1. Verificar carga del catálogo inicial en español (108 ejercicios base)
    await expect(page.getByRole('heading', { name: 'Ejercicios' })).toBeVisible();
    await expect(page.getByText('108 disponibles · 0 propios')).toBeVisible();

    // Captura visual 1: Catálogo inicial en viewport iPhone 390x844
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase1_catalogo_ios.png'),
      fullPage: false
    });

    // 2. Comprobar ausencia de desbordamiento horizontal en viewport 390x844
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    // 3. Verificar reglas anti-zoom Safari iOS (inputs >= 16px) y botones principales >= 44px
    const searchInput = page.getByTestId('search-exercises-input');
    const searchFontSize = await searchInput.evaluate((el) =>
      Number.parseFloat(window.getComputedStyle(el).fontSize)
    );
    expect(searchFontSize).toBeGreaterThanOrEqual(16);

    const newExerciseBtn = page.getByTestId('btn-new-exercise');
    const newBtnBox = await newExerciseBtn.boundingBox();
    expect(newBtnBox).not.toBeNull();
    expect(newBtnBox!.height).toBeGreaterThanOrEqual(44);
    expect(newBtnBox!.width).toBeGreaterThanOrEqual(44);

    for (const tabId of ['entrenar', 'ejercicios', 'historial', 'progreso', 'datos']) {
      const navBox = await page.getByTestId(`nav-${tabId}`).boundingBox();
      expect(navBox).not.toBeNull();
      expect(navBox!.height).toBeGreaterThanOrEqual(44);
      expect(navBox!.width).toBeGreaterThanOrEqual(44);
    }

    // 4. Búsqueda sin tildes en español ("jalon" -> "Jalón al Pecho en Polea")
    await searchInput.fill('jalon');
    await expect(page.getByText('Jalón al Pecho en Polea')).toBeVisible();
    await searchInput.fill('');

    // 5. Crear ejercicio personalizado con notas técnicas y descanso propio
    await newExerciseBtn.click();
    const modalDialog = page.getByRole('dialog');
    await expect(modalDialog).toBeVisible();

    // Verificar que todos los controles dentro del modal tienen font-size >= 16px
    const modalControlsFontSizes = await modalDialog
      .locator('input, select, textarea')
      .evaluateAll((elements) =>
        elements.map((el) => Number.parseFloat(window.getComputedStyle(el).fontSize))
      );
    for (const fs of modalControlsFontSizes) {
      expect(fs).toBeGreaterThanOrEqual(16);
    }

    await page.locator('#exercise-name-input').fill('Press Vikingo en Multipower');
    await page.locator('#exercise-muscle-select').selectOption('Hombros');
    await page.locator('#exercise-equipment-select').selectOption('Máquina');
    await page.getByRole('button', { name: '2 min', exact: true }).click();
    await page
      .locator('#exercise-notes-textarea')
      .fill('Banco a 75 grados, agarre neutro');

    // Captura visual 2: Bottom Sheet de nuevo ejercicio en iPhone 390x844
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase1_modal_ejercicio_ios.png'),
      fullPage: false
    });

    await page.getByRole('button', { name: 'Crear ejercicio' }).click();
    await expect(modalDialog).toBeHidden();

    await expect(page.getByText('109 disponibles · 1 propio')).toBeVisible();

    // 6. Persistencia real en IndexedDB tras recarga completa de página
    await page.reload();
    await page.getByTestId('nav-ejercicios').click();
    await expect(page.getByText('109 disponibles · 1 propio')).toBeVisible();
    await page.getByTestId('filter-only-custom').click();
    await expect(page.getByText('1 disponible · 1 propio')).toBeVisible();
    await expect(page.getByText('Press Vikingo en Multipower')).toBeVisible();
    await expect(page.getByText('Banco a 75 grados, agarre neutro')).toBeVisible();

    // 7. Funcionamiento 100% Offline (Service Worker Workbox + IndexedDB)
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    await context.setOffline(true);
    await page.reload();
    await page.getByTestId('nav-ejercicios').click();

    await expect(page.getByRole('heading', { name: 'Ejercicios' })).toBeVisible();
    await expect(page.getByText('109 disponibles · 1 propio')).toBeVisible();
    await page.getByTestId('filter-only-custom').click();
    await expect(page.getByText('1 disponible · 1 propio')).toBeVisible();
    await expect(page.getByText('Press Vikingo en Multipower')).toBeVisible();

    // Captura visual 3: App recargada en modo 100% Offline con datos persistidos
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase1_offline_persistido_ios.png'),
      fullPage: false
    });

    // Pulsar "Todos" restablece el filtro mostrando los 109 ejercicios
    await page.getByRole('button', { name: 'Todos', exact: true }).click();
    await expect(page.getByText('109 disponibles · 1 propio')).toBeVisible();

    await context.setOffline(false);

    // Recorrido por las 5 pestañas verificando ausencia de scroll horizontal y errores
    for (const tabId of ['entrenar', 'historial', 'progreso', 'datos', 'ejercicios']) {
      await page.getByTestId(`nav-${tabId}`).click();
      const overflowOnTab = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(overflowOnTab).toBe(false);
    }

    // 8. Consola 100% limpia (0 console.error y 0 pageerror)
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
