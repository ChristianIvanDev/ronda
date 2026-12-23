import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;
// En la computadora se usa el Chrome instalado; en GitHub Actions, el que trae Playwright.
const chrome = ci ? {} : { channel: 'chrome' };

export default defineConfig({
  testDir: 'pruebas',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: ci,
  // Una prueba que solo pasa al segundo intento se marca como inestable en el informe; no se esconde.
  retries: ci ? 1 : 0,
  workers: ci ? 4 : 6,
  reporter: [['list'], ['./pruebas/informe.ts']],
  use: { locale: 'es-MX', timezoneId: 'America/Mexico_City', contextOptions: { reducedMotion: 'reduce' }, trace: 'retain-on-failure' },
  projects: [
    { name: 'Chrome en computadora', use: { ...devices['Desktop Chrome'], ...chrome, viewport: { width: 1280, height: 900 } } },
    { name: 'Chrome en teléfono', use: { ...devices['Pixel 7'], ...chrome }, testIgnore: /sabotajes/ },
    // El Firefox de Playwright no arranca en algunos Windows; en GitHub Actions siempre corre.
    // Allí no hay tarjeta gráfica: sin forzarlo, Firefox niega el 3D que casi cualquier equipo tiene.
    ...(ci || process.env.RONDA_FIREFOX ? [{ name: 'Firefox en computadora', use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } }, testIgnore: /sabotajes/ }] : []),
    { name: 'Safari en teléfono', use: { ...devices['iPhone 14'] }, testIgnore: /sabotajes/ },
  ],
});
