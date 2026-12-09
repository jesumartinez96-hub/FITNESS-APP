import { defineConfig } from '@playwright/test';

// Evitar que variables de proxy interfieran con tráfico local hacia localhost en WebKit
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
delete process.env.http_proxy;
delete process.env.https_proxy;
process.env.NO_PROXY = 'localhost,127.0.0.1';

// Auditoría QA iOS en motor WebKit real de Safari y viewport de iPhone (390x844 @3x táctil)
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'webkit',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    locale: 'es-ES',
    colorScheme: 'dark'
  },
  webServer: {
    command: 'npx vite preview --host localhost --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      CI: '1',
      NO_PROXY: 'localhost,127.0.0.1'
    }
  }
});
