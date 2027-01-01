import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";
import { BLOCK_OTHER_SITES } from "./playwrightConfig.ts";

const URL = "http://127.0.0.1:8080";

/** The Playwright config for an app's screenshots. Only `screenshots.sh` uses it, inside a container. */
export default function screenshotsConfig(): PlaywrightTestConfig {
  return defineConfig({
    testMatch: "tests/screenshots.ts",
    fullyParallel: true,
    reporter: "list",
    snapshotPathTemplate: "{testDir}/tests/screenshots/{arg}{ext}",
    expect: {
      // A busy computer can take longer than the default 5 seconds to draw the page twice.
      timeout: 20_000,
      // No tolerance, since it lets a small change through, and the images drift from the app. Playwright still ignores a
      // pixel that looks like the smoothed edge of text or a line, which nobody can see.
      toHaveScreenshot: { threshold: 0, maxDiffPixels: 0 },
    },
    use: {
      baseURL: URL,
      // The smallest embed we support, where a part of the page is the most likely to run out of room.
      viewport: { width: 335, height: 600 },
      // Chromium otherwise redraws only part of what changed, which can leave the edges of text a shade off.
      launchOptions: {
        args: ["--disable-partial-raster", BLOCK_OTHER_SITES],
      },
    },
    webServer: {
      command:
        "node ../../node_modules/http-server/bin/http-server dist --port 8080",
      url: URL,
    },
  });
}
