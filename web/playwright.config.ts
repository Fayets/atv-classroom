import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  outputDir: "../auditoria/cinta-glass-referentes/pruebas/artefactos",
  reporter: [
    ["list"],
    [
      "json",
      {
        outputFile:
          "../auditoria/cinta-glass-referentes/pruebas/resultado.json",
      },
    ],
  ],
  use: {
    baseURL: "http://127.0.0.1:5197",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next dev -p 5197 -H 127.0.0.1",
    url: "http://127.0.0.1:5197",
    env: {
      NEXT_PUBLIC_PLAN_ENDPOINT: "http://127.0.0.1:5198/roadmap",
      NEXT_DIST_DIR: ".next-pruebas",
    },
    reuseExistingServer: false,
    timeout: 60000,
  },
});
