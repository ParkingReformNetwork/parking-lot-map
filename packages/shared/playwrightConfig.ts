import { randomInt } from "node:crypto";
import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";

/**
 * The Playwright config for an app.
 *
 * Every run starts its own server on a free port, so that runs in several worktrees, or of both apps, can't test each
 * other's code.
 *
 * *Rejected: `reuseExistingServer`, because Playwright can't tell which worktree or app a server is for.*
 */
export default function appTestConfig(): PlaywrightTestConfig {
  return defineConfig({
    // Playwright sets TEST_SERVER_PORT from the named group below, before it loads this file again in each worker.
    use: { baseURL: `http://127.0.0.1:${process.env.TEST_SERVER_PORT}` },
    webServer: {
      command: process.env.TEST_DIST
        ? // When http-server looks for a free port itself, two that start together choose the same one and one crashes.
          `pnpm serve-dist --port ${randomInt(10_000, 32_000)}`
        : // Without `--bypass-lock`, Vite refuses to start while `pnpm start` is running for the same app.
          "pnpm start --port 0 --bypass-lock",
      wait: { stdout: /http:\/\/127\.0\.0\.1:(?<test_server_port>\d+)/ },
    },
  });
}
