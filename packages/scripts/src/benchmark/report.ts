import type { RunResult } from "./measure.ts";

interface Stat {
  median: number;
  min: number;
  max: number;
}

interface TaskTimes<T> {
  total: T;
  stages: Record<string, T>;
}

/** What `benchmark` writes, and `compare-benchmarks` reads. */
export interface BenchmarkResults {
  timestamp: string;
  gitCommit: string;
  url: string;
  numCities: number;
  tasks: Record<string, TaskTimes<Stat>>;
  transfer: Stat;
  runs: { tasks: Record<string, TaskTimes<number>>; totalBytes: number }[];
}

interface Stage {
  key: string;
  label: string;
  note?: string;
  value: (run: RunResult) => number;
}

interface Task {
  key: string;
  label: string;
  note?: string;
  total: (run: RunResult) => number;
  /** These add up to the total. */
  stages: Stage[];
}

const TASKS: Task[] = [
  {
    key: "initialLoad",
    label: "Initial page load",
    total: ({ initialLoad }) => initialLoad.paintedMs,
    stages: [
      {
        key: "network",
        label: "network",
        note: "HTML downloaded",
        value: ({ initialLoad }) => initialLoad.responseEndMs,
      },
      {
        key: "firstPaint",
        label: "first paint",
        note: "first pixels",
        value: ({ initialLoad }) =>
          initialLoad.firstContentfulPaintMs - initialLoad.responseEndMs,
      },
      {
        key: "dataFetch",
        label: "data fetch",
        note: "largest resource",
        value: ({ initialLoad }) =>
          initialLoad.dataFetchedMs - initialLoad.firstContentfulPaintMs,
      },
      {
        key: "jsBuild",
        label: "JS build",
        note: "bootstrap",
        value: ({ initialLoad }) =>
          initialLoad.scorecardReadyMs - initialLoad.dataFetchedMs,
      },
      {
        key: "render",
        label: "render",
        note: "scorecard visible",
        value: ({ initialLoad }) =>
          initialLoad.paintedMs - initialLoad.scorecardReadyMs,
      },
    ],
  },
  {
    key: "cityChange",
    label: "Change city",
    note: "Atlanta, GA -> Corpus Christi, TX",
    total: ({ cityChange }) => cityChange.paintedMs,
    stages: [
      { key: "js", label: "JS", value: ({ cityChange }) => cityChange.jsMs },
      {
        key: "paint",
        label: "paint",
        value: ({ cityChange }) => cityChange.paintedMs - cityChange.jsMs,
      },
    ],
  },
];

export function summarize(values: number[]): Stat {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return {
    median:
      sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid],
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

function mapTasks<T>(
  measure: (value: (run: RunResult) => number) => T,
): Record<string, TaskTimes<T>> {
  return Object.fromEntries(
    TASKS.map(({ key, total, stages }) => [
      key,
      {
        total: measure(total),
        stages: Object.fromEntries(
          stages.map((stage) => [stage.key, measure(stage.value)]),
        ),
      },
    ]),
  );
}

export function createResults(
  runs: RunResult[],
  source: Pick<BenchmarkResults, "timestamp" | "gitCommit" | "url">,
): BenchmarkResults {
  return {
    ...source,
    numCities: runs[0].numCities,
    tasks: mapTasks((value) => summarize(runs.map(value))),
    transfer: summarize(runs.map((run) => run.totalBytes)),
    runs: runs.map((run) => ({
      tasks: mapTasks((value) => value(run)),
      totalBytes: run.totalBytes,
    })),
  };
}

export function formatMs(ms: number): string {
  return `${ms.toFixed(0)} ms`;
}

export function formatMb(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

function formatStat(
  { median, min, max }: Stat,
  format: (value: number) => string,
): string {
  return `median ${format(median)} (min ${format(min)}, max ${format(max)})`;
}

export function printRun(run: RunResult, label: string): void {
  console.log(
    `${label}: initial ${formatMs(run.initialLoad.paintedMs)} painted, ` +
      `city change ${formatMs(run.cityChange.paintedMs)}, ` +
      `transfer ${formatMb(run.totalBytes)}`,
  );
}

export function printSummary(
  { numCities, tasks, transfer, url: baseUrl }: BenchmarkResults,
  runs: RunResult[],
): void {
  console.log(`\n===== Summary =====`);
  console.log(`Cities available: ${numCities}\n`);

  for (const task of TASKS) {
    const { total, stages } = tasks[task.key];
    const note = task.note ? `  ${task.note}` : "";
    console.log(
      `${task.label.padEnd(20)} ${formatStat(total, formatMs)}${note}`,
    );
    for (const stage of task.stages) {
      const median = formatMs(stages[stage.key].median).padStart(7);
      const stageNote = stage.note ? `  ${stage.note}` : "";
      console.log(`  ${stage.label.padEnd(14)}${median}${stageNote}`);
    }
  }
  console.log(`\n${"Transfer".padEnd(20)} ${formatStat(transfer, formatMb)}`);

  const medianRun = [...runs].sort((a, b) => a.totalBytes - b.totalBytes)[
    Math.floor(runs.length / 2)
  ];
  const largest = Object.entries(medianRun.resources)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);
  console.log(`\nLargest resources (cold load):`);
  for (const [url, bytes] of largest) {
    const name = url.replace(baseUrl, "").split("?")[0];
    console.log(`  ${formatMb(bytes).padStart(9)}  ${name}`);
  }
}
