import { compareResults } from "./benchmark/compare.ts";
import type { BenchmarkResults } from "./benchmark/report.ts";
import { readJson } from "./json.ts";
import { runScript } from "./runScript.ts";

function describe(path: string, results: BenchmarkResults): string {
  const { gitCommit, timestamp, numCities } = results;
  return `${path} (commit ${gitCommit}, ${timestamp}, ${numCities} cities)`;
}

async function main(): Promise<void> {
  const paths = process.argv.slice(2);
  if (paths.length !== 2) {
    throw new Error(
      "Must provide exactly two arguments: the results from before and after. For example,\n" +
        "  pnpm -F scripts compare-benchmarks benchmark-results/before.json benchmark-results/after.json",
    );
  }
  const [beforePath, afterPath] = paths;
  const before = await readJson<BenchmarkResults>(beforePath, "before");
  const after = await readJson<BenchmarkResults>(afterPath, "after");

  console.log(`Before: ${describe(beforePath, before)}`);
  console.log(`After:  ${describe(afterPath, after)}\n`);
  if (before.numCities !== after.numCities) {
    console.warn(
      "WARNING: the city counts differ, so the results are not comparable\n",
    );
  }
  console.log(compareResults(before, after));
}

runScript(main);
