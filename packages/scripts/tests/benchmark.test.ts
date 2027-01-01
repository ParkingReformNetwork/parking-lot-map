import { expect, test } from "@playwright/test";

import { compareResults } from "../src/benchmark/compare";
import type { RunResult } from "../src/benchmark/measure";
import {
  type BenchmarkResults,
  createResults,
  summarize,
} from "../src/benchmark/report";

test.describe("summarize()", () => {
  test("takes the middle of an odd number of values", () => {
    expect(summarize([10, 9, 1])).toEqual({ median: 9, min: 1, max: 10 });
  });

  test("takes the mean of the middle two of an even number", () => {
    expect(summarize([10, 2, 1, 5])).toEqual({ median: 3.5, min: 1, max: 10 });
  });
});

test("createResults() splits each total into stages that add up to it", () => {
  const source = {
    timestamp: "2027-01-01T00:00:00.000Z",
    gitCommit: "abc1234",
    url: "http://127.0.0.1:8080",
  };
  const run: RunResult = {
    initialLoad: {
      responseEndMs: 10,
      firstContentfulPaintMs: 30,
      dataFetchedMs: 70,
      scorecardReadyMs: 150,
      paintedMs: 310,
    },
    cityChange: { jsMs: 5, paintedMs: 25 },
    numCities: 108,
    totalBytes: 1_000,
    resources: {},
  };
  const only = (value: number) => ({ median: value, min: value, max: value });

  expect(createResults([run], source)).toEqual({
    ...source,
    numCities: 108,
    tasks: {
      initialLoad: {
        total: only(310),
        stages: {
          network: only(10),
          firstPaint: only(20),
          dataFetch: only(40),
          jsBuild: only(80),
          render: only(160),
        },
      },
      cityChange: {
        total: only(25),
        stages: { js: only(5), paint: only(20) },
      },
    },
    transfer: only(1_000),
    runs: [
      {
        tasks: {
          initialLoad: {
            total: 310,
            stages: {
              network: 10,
              firstPaint: 20,
              dataFetch: 40,
              jsBuild: 80,
              render: 160,
            },
          },
          cityChange: { total: 25, stages: { js: 5, paint: 20 } },
        },
        totalBytes: 1_000,
      },
    ],
  });
});

test.describe("compareResults()", () => {
  const stat = (median: number) => ({ median, min: median, max: median });

  const results = (
    tasks: BenchmarkResults["tasks"],
    transferBytes: number,
  ): BenchmarkResults => ({
    timestamp: "2027-01-01T00:00:00.000Z",
    gitCommit: "abc1234",
    url: "http://127.0.0.1:8080",
    numCities: 108,
    tasks,
    transfer: stat(transferBytes),
    runs: [],
  });

  test("shows how each median changed", () => {
    const before = results(
      { load: { total: stat(200), stages: { js: stat(150), paint: stat(0) } } },
      1_000_000,
    );
    const after = results(
      { load: { total: stat(150), stages: { js: stat(150), paint: stat(3) } } },
      1_250_000,
    );
    expect(compareResults(before, after).split("\n")).toEqual([
      "Metric                          Before         After         Delta   Delta %",
      "----------------------------------------------------------------------------",
      "load                            200 ms        150 ms        -50 ms    -25.0%",
      "  js                            150 ms        150 ms         +0 ms     +0.0%",
      "  paint                           0 ms          3 ms         +3 ms       n/a",
      "transfer                       1.00 MB       1.25 MB      +0.25 MB    +25.0%",
    ]);
  });

  test("leaves out what only one of the two measured", () => {
    const before = results(
      {
        load: { total: stat(1), stages: { js: stat(1), old: stat(1) } },
        oldTask: { total: stat(1), stages: {} },
      },
      1,
    );
    const after = results(
      {
        load: { total: stat(1), stages: { js: stat(1), new: stat(1) } },
        newTask: { total: stat(1), stages: {} },
      },
      1,
    );
    const labels = compareResults(before, after)
      .split("\n")
      .slice(2)
      .map((row) => row.trim().split(" ")[0]);
    expect(labels).toEqual(["load", "js", "transfer"]);
  });
});
