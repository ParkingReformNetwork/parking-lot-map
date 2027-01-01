import { type BenchmarkResults, formatMb, formatMs } from "./report.ts";

function formatRow(
  label: string,
  before: string,
  after: string,
  delta: string,
  percent: string,
): string {
  return (
    label.padEnd(24) +
    before.padStart(14) +
    after.padStart(14) +
    delta.padStart(14) +
    percent.padStart(10)
  );
}

function withSign(value: number, formatted: string): string {
  return value >= 0 ? `+${formatted}` : formatted;
}

function compareMedians(
  label: string,
  before: { median: number },
  after: { median: number },
  format: (value: number) => string,
): string {
  const delta = after.median - before.median;
  const percent = (delta / before.median) * 100;
  return formatRow(
    label,
    format(before.median),
    format(after.median),
    withSign(delta, format(delta)),
    before.median === 0 ? "n/a" : withSign(percent, `${percent.toFixed(1)}%`),
  );
}

/** A table of the medians. It leaves out what only one of the two measured. */
export function compareResults(
  before: BenchmarkResults,
  after: BenchmarkResults,
): string {
  const header = formatRow("Metric", "Before", "After", "Delta", "Delta %");

  const taskRows = Object.entries(before.tasks)
    .filter(([key]) => key in after.tasks)
    .flatMap(([key, task]) => {
      const afterTask = after.tasks[key];
      return [
        compareMedians(key, task.total, afterTask.total, formatMs),
        ...Object.entries(task.stages)
          .filter(([stageKey]) => stageKey in afterTask.stages)
          .map(([stageKey, stage]) =>
            compareMedians(
              `  ${stageKey}`,
              stage,
              afterTask.stages[stageKey],
              formatMs,
            ),
          ),
      ];
    });

  return [
    header,
    "-".repeat(header.length),
    ...taskRows,
    compareMedians("transfer", before.transfer, after.transfer, formatMb),
  ].join("\n");
}
