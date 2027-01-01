import { defineConfig } from "@playwright/test";

const APPS = { primary: 4801, ct: 4802 };
const SIZES = {
  computer: { width: 1280, height: 800 },
  embed: { width: 335, height: 600 },
};

export default defineConfig({
  testMatch: "*.screenshot.ts",
  fullyParallel: true,
  reporter: "list",
  snapshotPathTemplate: "{testDir}/images/{projectName}/{arg}{ext}",
  // Exact, since any tolerance lets a small change through, and the images drift from the app.
  expect: { toHaveScreenshot: { threshold: 0, maxDiffPixels: 0 } },
  use: {
    // Chromium otherwise redraws only part of what changed, which can leave the edges of text a shade off.
    launchOptions: { args: ["--disable-partial-raster"] },
  },
  projects: Object.entries(APPS).flatMap(([app, port]) =>
    Object.entries(SIZES).map(([size, viewport]) => ({
      name: `${app}-${size}`,
      testMatch: `${app}.screenshot.ts`,
      use: { baseURL: `http://127.0.0.1:${port}`, viewport },
    })),
  ),
  webServer: Object.entries(APPS).map(([app, port]) => ({
    command: `node ../node_modules/http-server/bin/http-server ../packages/${app}/dist --port ${port}`,
    url: `http://127.0.0.1:${port}`,
  })),
});
