import {defineConfig} from '@playwright/test';

const port = '4173';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/browser',
  use: {
    baseURL,
    browserName: 'chromium',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npm run dev',
    env: {PORT: port},
    url: baseURL,
  },
});
