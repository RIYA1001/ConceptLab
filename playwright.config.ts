import { defineConfig } from '@playwright/test'

const port = Number(process.env.CONCEPTLAB_TEST_PORT ?? 4178)
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 90000,
  use: { baseURL, actionTimeout: 15000 },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})
