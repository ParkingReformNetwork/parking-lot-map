import { fileURLToPath } from "node:url";

/**
 * Scripts use file paths relative to the repository root, but
 * `pnpm -F scripts <cmd>` runs them from packages/scripts, so change into
 * the repo root first.
 */
export function runScript(main: () => Promise<void>): void {
  process.chdir(fileURLToPath(new URL("../../..", import.meta.url)));
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
