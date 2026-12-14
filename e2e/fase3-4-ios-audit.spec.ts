import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.PWA_AUDIT_ARTIFACT_DIR ?? path.resolve(process.cwd(), 'test-results', 'artifacts');
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

test.describe('Auditoría QA iOS — Fases 3 y 4 (PRs en vivo, Gráficas 1RM y Volumen Mensual, Backup JSON y Offline Final)', () => {
  test('verifica PRs en vivo sin contaminación de calentamiento, gráficas 1RM/Mensual, exportación/importación JSON y modo 100% offline', async ({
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

    // 1. Crear rutina y registrar Sesión 1 con Calentamiento pesado (120 kg) + Normal (80x10) + Rest-Pause (80x10+4+3)
    await page.getByTestId('btn-new-routine').click();
    await page.getByTestId('routine-name-input').fill('Pecho Fuerza');
    await page.getByTestId('routine-add-exercises-btn').click();
    await page.getByTestId('picker-search-input').fill('press de banca con barra');
    await page.getByTestId('picker-item-ex_press_banca_barra').click();
    await page.getByTestId('picker-confirm-btn').click();
    await page.getByTestId('routine-save-btn').click();

    await page.getByRole('button', { name: 'Iniciar rutina' }).click();

    // Serie 0: Calentamiento de 120 kg x 10 (1200 kg que JAMÁS deben contar en PRs, 1RM ni Volumen Mensual)
    await page.getByTestId('set-type-btn-0').click();
    await page.getByTestId('select-set-type-warmup').click();
    await page.getByTestId('set-0-kg').fill('120');
    await page.getByTestId('set-0-reps').fill('10');
    await page.getByTestId('set-complete-btn-0').click();

    // Serie 1: Normal 80 kg x 10 (1RM = 106.7 kg, vol = 800 kg)
    await page.getByTestId('set-1-kg').fill('80');
    await page.getByTestId('set-1-reps').fill('10');
    await page.getByTestId('set-complete-btn-1').click();

    // Serie 2: Rest-Pause 80 kg x 10 + 4 + 3 (1RM solo tramo 1 = 106.7 kg; vol = 80 * 17 = 1360 kg)
    await page.getByTestId('set-type-btn-2').click();
    await page.getByTestId('select-set-type-rest_pause').click();
    await page.getByTestId('set-2-kg').fill('80');
    await page.getByTestId('set-2-reps').fill('10');
    await page.getByTestId('set-2-mini-0').fill('4');
    await page.getByTestId('set-2-add-mini').click();
    await page.getByTestId('set-2-mini-1').fill('3');
    await page.getByTestId('set-complete-btn-2').click();

    await page.getByTestId('btn-finish-workout').click();
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // 2. Iniciar Sesión 2 y comprobar medallas de PR EN VIVO al marcar serie de 90 kg x 10
    await page.getByRole('button', { name: 'Iniciar rutina' }).click();
    await page.getByTestId('set-0-kg').fill('90');
    await page.getByTestId('set-0-reps').fill('10');
    await page.getByTestId('set-complete-btn-0').click();

    // Debe aparecer al instante la insignia de PR Peso y PR 1RM en la propia fila de la serie
    const livePrRow = page.getByTestId('set-0-live-prs');
    await expect(livePrRow).toBeVisible();
    await expect(livePrRow.getByText('PR Peso')).toBeVisible();
    await expect(livePrRow.getByText('PR 1RM')).toBeVisible();

    // Captura visual Fase 3.1: Insignias PR en vivo durante el entrenamiento
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase3_pr_en_vivo_ios.png'),
      fullPage: false
    });

    await page.getByTestId('rest-skip-btn').click();
    await page.getByTestId('btn-finish-workout').click();
    await expect(page.getByTestId('workout-completed-summary')).toBeVisible();

    // 3. Verificar pestaña PROGRESO (Gráfica 1RM, Récords y Gráfica de Volumen Mensual)
    await page.getByTestId('nav-progreso').click();
    await expect(page.getByRole('heading', { name: 'Progreso' })).toBeVisible();

    // Volumen total efectivo = (800 + 1360) + 900 = 3060 kg (excluyendo los 1200 kg de calentamiento)
    await expect(page.getByTestId('analytics-total-workouts')).toHaveText('2');
    await expect(page.getByTestId('analytics-total-volume')).toHaveText('3060 kg');
    await expect(page.getByTestId('analytics-total-prs')).toHaveText('2');

    // Comprobar las 3 tarjetas de PRs de Press de Banca con Barra:
    // - Mayor Peso: 90 kg (jamás 120 kg del calentamiento)
    // - Mejor 1RM: 120 kg (90*(1+10/30)=120, jamás inflado por mini-series del Rest-Pause)
    // - Mejor Serie (Volumen): 1360 kg (del Rest-Pause 80 * 17)
    await expect(page.getByTestId('pr-stat-max-weight')).toHaveText('90 kg');
    await expect(page.getByTestId('pr-stat-max-1rm')).toHaveText('120 kg');
    await expect(page.getByTestId('pr-stat-max-volume')).toHaveText('1360 kg');

    // Probar selector de métricas de la gráfica de Volumen Mensual
    await expect(page.getByTestId('monthly-selected-hud')).toContainText('3060 kg');
    await page.getByTestId('monthly-metric-workouts').click();
    await expect(page.getByTestId('monthly-selected-hud')).toContainText('2 sesiones');
    await page.getByTestId('monthly-metric-sets').click();
    await expect(page.getByTestId('monthly-selected-hud')).toContainText('3 series efec.');
    await page.getByTestId('monthly-metric-volume').click();

    const overflowAnalytics = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflowAnalytics).toBe(false);

    // Captura visual Fase 3.2/3.3: Pestaña Progreso con Gráfica 1RM y Volumen Mensual
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase3_progreso_ios.png'),
      fullPage: true
    });

    // 4. Fase 4: Exportar Copia de Seguridad (.json), borrar datos, probar JSON corrupto y restaurar
    await page.getByTestId('nav-datos').click();
    await expect(page.getByRole('heading', { name: 'Datos y Ajustes' })).toBeVisible();
    await expect(page.getByTestId('settings-workouts-count')).toHaveText('2');
    await expect(page.getByTestId('settings-routines-count')).toHaveText('1');

    // Captura visual Fase 4.1: Pestaña Datos y Ajustes en iPhone
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase4_datos_backup_ios.png'),
      fullPage: false
    });

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('btn-export-backup').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^fuerza-backup-\d{4}-\d{2}-\d{2}\.json$/);

    const backupFilePath = path.join(ARTIFACT_DIR, 'scratch', download.suggestedFilename());
    fs.mkdirSync(path.dirname(backupFilePath), { recursive: true });
    await download.saveAs(backupFilePath);
    const exportedRaw = fs.readFileSync(backupFilePath, 'utf-8');
    const exportedJson = JSON.parse(exportedRaw) as {
      app: string;
      summary: { workoutsCount: number; routinesCount: number };
    };
    expect(exportedJson.app).toBe('pwa-fuerza-ios');
    expect(exportedJson.summary.workoutsCount).toBe(2);

    // Borrar la rutina actual y los entrenamientos para verificar restauración real desde 0
    await page.getByTestId('nav-entrenar').click();
    await page.getByRole('button', { name: 'Eliminar rutina Pecho Fuerza' }).click();
    await page.getByRole('button', { name: 'Eliminar rutina Pecho Fuerza' }).click();
    await expect(page.getByText('0 rutinas guardadas')).toBeVisible();

    await page.getByTestId('nav-datos').click();
    await expect(page.getByTestId('settings-routines-count')).toHaveText('0');

    // Probar rechazo seguro de JSON corrupto
    const corruptPath = path.join(ARTIFACT_DIR, 'scratch', 'corrupt.json');
    fs.writeFileSync(corruptPath, '{ json_roto ');
    await page.getByTestId('backup-file-input').setInputFiles(corruptPath);
    await expect(page.getByTestId('backup-status-notice')).toContainText(
      'no es un JSON válido'
    );

    // Subir el archivo de backup real -> verificar cuadro de confirmación previa
    await page.getByTestId('backup-file-input').setInputFiles(backupFilePath);
    await expect(page.getByTestId('backup-confirm-card')).toBeVisible();

    // Captura visual Fase 4.2: Confirmación informada antes de restaurar copia JSON
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'fase4_confirmar_restauracion_ios.png'),
      fullPage: false
    });

    await page.getByTestId('btn-confirm-restore').click();
    await expect(page.getByTestId('backup-status-notice')).toContainText(
      'Datos restaurados con éxito'
    );
    await expect(page.getByTestId('settings-workouts-count')).toHaveText('2');
    await expect(page.getByTestId('settings-routines-count')).toHaveText('1');

    // 5. Prueba integral final 100% OFFLINE recorriendo las 5 pestañas tras recarga completa
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await context.setOffline(true);
    await page.reload();

    // Comprobar que rutina, catálogo, historial, gráficas 1RM/mensual y datos cargan sin internet
    await expect(page.getByText('Pecho Fuerza')).toBeVisible();

    await page.getByTestId('nav-progreso').click();
    await expect(page.getByTestId('analytics-total-volume')).toHaveText('3060 kg');
    await expect(page.getByTestId('pr-stat-max-1rm')).toHaveText('120 kg');

    for (const tabId of ['entrenar', 'ejercicios', 'historial', 'progreso', 'datos']) {
      await page.getByTestId(`nav-${tabId}`).click();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);

      const controlFontSizes = await page
        .locator('input:visible, select:visible, textarea:visible')
        .evaluateAll((els) =>
          els.map((el) => Number.parseFloat(window.getComputedStyle(el).fontSize))
        );
      for (const fsVal of controlFontSizes) {
        expect(fsVal).toBeGreaterThanOrEqual(16);
      }
    }

    await context.setOffline(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('funciona sin ningún error 404 bajo subruta simulada de GitHub Pages (/fuerza-app/)', async ({
    page
  }) => {
    const distDir = path.resolve(process.cwd(), 'dist');
    const mimeTypes: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.webmanifest': 'application/manifest+json; charset=utf-8'
    };

    const server = http.createServer((req, res) => {
      const reqUrl = (req.url ?? '/').split('?')[0] ?? '/';
      // Cualquier petición fuera de /fuerza-app/ devuelve 404 estricto para detectar rutas absolutas rotas
      if (!reqUrl.startsWith('/fuerza-app/')) {
        res.writeHead(404);
        res.end('Not Found outside subpath');
        return;
      }

      const relPath = reqUrl.slice('/fuerza-app/'.length) || 'index.html';
      const filePath = path.join(distDir, relPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const ext = path.extname(filePath);
      res.writeHead(200, {
        'Content-Type': mimeTypes[ext] ?? 'application/octet-stream'
      });
      res.end(fs.readFileSync(filePath));
    });

    await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
    const port = (server.address() as AddressInfo).port;

    const failedUrls: string[] = [];
    page.on('response', (resp) => {
      if (resp.status() >= 400) {
        failedUrls.push(`${resp.status()} ${resp.url()}`);
      }
    });

    try {
      await page.goto(`http://localhost:${port}/fuerza-app/`);
      await expect(page.getByRole('heading', { name: 'Entrenar' })).toBeVisible();
      await page.getByTestId('nav-ejercicios').click();
      await expect(page.getByText('108 disponibles · 0 propios')).toBeVisible();
      expect(failedUrls).toEqual([]);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
