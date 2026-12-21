import { defineConfig, devices } from '@playwright/test';

// Conductor gives each workspace its own port range, so parallel workspaces don't collide.
const port = Number(process.env['CONDUCTOR_PORT'] ?? 4328) + 1;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // A stray test.only would otherwise pass CI with most tests skipped.
  forbidOnly: Boolean(process.env['CI']),
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    // --ignore-lock keeps the server in the foreground; Astro backgrounds it when an AI agent runs it.
    command: `npm run build && npm run preview -- --port ${port} --ignore-lock`,
    url: baseURL,
    timeout: 180_000,
  },
});
