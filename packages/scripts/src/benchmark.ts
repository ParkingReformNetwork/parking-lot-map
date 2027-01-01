import { execSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { type Browser, chromium } from "@playwright/test";

import { measureRun, type RunResult } from "./benchmark/measure.ts";
import { createResults, printRun, printSummary } from "./benchmark/report.ts";
import { runScript } from "./runScript.ts";

interface Args {
  runs: number;
  headed: boolean;
  out: string;
}

function determineArgs(): Args {
  const { values } = parseArgs({
    options: {
      runs: { type: "string", default: "15" },
      headed: { type: "boolean", default: false },
      out: { type: "string", default: "benchmark-results/latest.json" },
    },
  });
  const runs = Number(values.runs);
  if (!Number.isInteger(runs) || runs < 1) {
    throw new Error(`--runs must be a positive integer, got: ${values.runs}`);
  }
  return { ...values, runs };
}

function determineBaseUrl(): string {
  const { PORT } = process.env;
  if (!PORT) {
    // No default, because another worktree's server could be on it.
    throw new Error("Set PORT to the port that `serve-dist` printed.");
  }
  return `http://127.0.0.1:${PORT}`;
}

async function assertServerReachable(baseUrl: string): Promise<void> {
  try {
    const response = await fetch(baseUrl, {
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
  } catch (error) {
    throw new Error(
      `Server not reachable at ${baseUrl} (${(error as Error).message}).\n` +
        `Start it first, e.g.:\n` +
        `  pnpm -F primary build\n` +
        `  pnpm -F primary serve-dist\n` +
        `Then set PORT to the port it prints.`,
    );
  }
}

async function measureRuns(
  browser: Browser,
  baseUrl: string,
  count: number,
): Promise<RunResult[]> {
  const runs: RunResult[] = [];
  for (let i = 1; i <= count; i += 1) {
    const run = await measureRun(browser, baseUrl);
    printRun(run, `Run ${i}/${count}`);
    runs.push(run);
  }
  return runs;
}

function gitCommit(): string {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

async function main(): Promise<void> {
  const args = determineArgs();
  const baseUrl = determineBaseUrl();
  await assertServerReachable(baseUrl);

  console.log(`Benchmarking ${baseUrl} over ${args.runs} run(s)...\n`);
  const browser = await chromium.launch({ headless: !args.headed });
  const runs = await measureRuns(browser, baseUrl, args.runs).finally(() =>
    browser.close(),
  );

  const results = createResults(runs, {
    timestamp: new Date().toISOString(),
    gitCommit: gitCommit(),
    url: baseUrl,
  });
  printSummary(results, runs);

  await fs.mkdir(path.dirname(args.out), { recursive: true });
  await fs.writeFile(args.out, `${JSON.stringify(results, null, 2)}\n`);
  console.log(`\nWrote results to ${args.out}`);
}

runScript(main);
