import { defineConfig, devices } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { type AddressInfo, createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const freePort = () =>
  new Promise<string>((resolve, reject) => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => resolve(String(port)));
    });
  });

// Playwright loads this file again in each worker. The first load picks the
// port and a folder for the build, and the workers inherit them through the
// environment, so every test talks to the same server. The server makes the
// folder, so loading the config to list tests leaves nothing behind.
process.env.E2E_WEB_PORT ??= await freePort();
process.env.E2E_DIR ??= join(tmpdir(), `countdown-timer-e2e-${randomUUID()}`);

const web = process.env.E2E_WEB_PORT;
const node = `"${process.execPath}"`;
const vite = `${node} node_modules/vite/bin/vite.js`;
const app = `"${join(process.env.E2E_DIR, "app")}"`;
const baseURL = `http://127.0.0.1:${web}`;

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  outputDir: "reports/e2e/results",
  fullyParallel: true,
  forbidOnly: process.env.CI !== undefined,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "reports/e2e/html" }],
  ],
  globalTeardown: "./e2e/teardown.ts",
  use: {
    baseURL,
    trace: "retain-on-failure",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "phone",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  // The production build, as users get it. Nothing here touches `pnpm dev`.
  webServer: {
    // The Playwright extension keeps its servers running between runs, and
    // Vite refuses a second preview of a project without --bypass-lock.
    // Each run builds into its own folder, so two runs can't clash.
    command: `${vite} build --outDir ${app} --emptyOutDir --logLevel error && ${vite} preview --bypass-lock --outDir ${app} --port ${web} --strictPort --host 127.0.0.1`,
    url: baseURL,
  },
});
