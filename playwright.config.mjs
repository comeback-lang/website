// The tests in a browser: Playwright's headless Chromium, the build Playwright pins (just
// browser downloads it), against the built site served by tools/serve.mjs with the headers
// of production, so every page is tested under its Content Security Policy.
//
// The reference images are in tests/screenshots, one folder a platform, since fonts are
// drawn a little differently on each. They are rewritten only by `just test-update`, and the
// designer approves them before they are committed. The browser draws text with the settings
// of tests/fonts.conf, not with those of the machine, so the pictures are the same on every
// Linux. In CI, each failure is also written as an annotation of the run, which anyone can read.

import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const port = 4321;
const fontconfig = fileURLToPath(new URL('./tests/fonts.conf', import.meta.url));

export default defineConfig({
  testDir: 'tests',
  snapshotPathTemplate: '{testDir}/screenshots/{platform}/{arg}{ext}',
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    browserName: 'chromium',
    headless: true,
    launchOptions: { env: { ...process.env, FONTCONFIG_FILE: fontconfig } },
  },
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css' },
  },
  webServer: {
    command: `node tools/serve.mjs sites/www/dist sites/www/headers.mjs ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
