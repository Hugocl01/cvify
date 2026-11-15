import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const CI = !!process.env.CI

/**
 * End-to-end tests run against the production build (`pnpm build` first), because that is what
 * ships: the service worker only registers in production, and the bundle/streaming behaviour
 * differs from `next dev`.
 *
 *   pnpm build && pnpm e2e
 *
 * Locally this uses your installed Google Chrome (no browser download). CI installs Playwright's
 * Chromium. Override with PW_CHANNEL=chromium to use the bundled one locally.
 *
 * WebKit (Safari's engine) runs the specs that lean on browser APIs where engines differ — rendering the
 * PDF through an SVG foreignObject, IndexedDB, downloads, WebCrypto (sync). The rest (axe, CSP
 * headers, phone layouts) doesn't depend on the engine and stays Chromium-only to keep CI quick.
 * Needs `pnpm exec playwright install webkit`.
 */
const WEBKIT_SPECS = ['smoke', 'editor', 'import-export', 'share', 'storage', 'sync', 'tabs'].map((name) => new RegExp(`(^|/)${name}\\.spec\\.ts$`))
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // The app's default locale is Spanish; pinning the browser locale keeps next-intl from redirecting to /en.
    locale: 'es-ES',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { channel: process.env.PW_CHANNEL ?? (CI ? undefined : 'chrome'), viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'webkit',
      testMatch: WEBKIT_SPECS,
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: `pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 120_000,
    // A production build has no short-link storage unless configured; use the in-memory one for tests.
    env: { SHARE_STORE: 'memory' },
  },
})
