import fs from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { compareIds } from "../src/cityId";

async function assertSortedGeojson(filePath: string): Promise<void> {
  const rawData = await fs.readFile(filePath, "utf8");
  const data = JSON.parse(rawData);
  const sortedFeatures = [...data.features].sort((a, b) =>
    compareIds(a.properties.id, b.properties.id),
  );
  expect(data.features).toEqual(sortedFeatures);
}

async function assertSortedStats(filePath: string): Promise<void> {
  const rawData = await fs.readFile(filePath, "utf8");
  const data = JSON.parse(rawData);
  const sortedKeys = Object.keys(data).sort(compareIds);
  expect(Object.keys(data)).toEqual(sortedKeys);
}

test("city-boundaries.geojson features are sorted alphabetically", async () => {
  await assertSortedGeojson("../ct/data/city-boundaries.geojson");
  await assertSortedGeojson("../primary/data/city-boundaries.geojson");
});

test("city-stats.json is sorted alphabetically", async () => {
  await assertSortedStats("../ct/data/city-stats.json");
  await assertSortedStats("../primary/data/city-stats.json");
});

async function assertKeysAgree(dataDir: string): Promise<void> {
  const stats = JSON.parse(
    await fs.readFile(`${dataDir}/city-stats.json`, "utf8"),
  );
  const statsKeys = Object.keys(stats).sort();

  const boundaries = JSON.parse(
    await fs.readFile(`${dataDir}/city-boundaries.geojson`, "utf8"),
  );
  const boundaryIds = boundaries.features
    .map((feature: { properties: { id: string } }) => feature.properties.id)
    .sort();

  const parkingLotFiles = (await fs.readdir(`${dataDir}/parking-lots`))
    .map((fileName) => fileName.replace(/\.geojson$/, ""))
    .sort();

  expect(boundaryIds).toEqual(statsKeys);
  expect(parkingLotFiles).toEqual(statsKeys);
}

test("city-stats.json, city-boundaries.geojson, and parking-lots/ agree on city IDs", async () => {
  await assertKeysAgree("../ct/data");
  await assertKeysAgree("../primary/data");
});

type Stats = Record<string, string | null>;

const COUNT = /^\d{1,3}(,\d{3})*$/;

const isCount = (value: string | null) => value !== null && COUNT.test(value);

const VALID_VALUES: Record<
  string,
  { isValid: (value: string | null) => boolean; expected: string }
> = {
  percentage: {
    isValid: (value) => value !== null && /^(\d{1,2}(\.\d)?|100)%$/.test(value),
    expected: "a percentage, e.g. 26%",
  },
  population: { isValid: isCount, expected: "a number, e.g. 498,715" },
  urbanizedAreaPopulation: {
    isValid: isCount,
    expected: "a number, e.g. 498,715",
  },
  parkingScore: {
    isValid: (value) => value === null || /^(\d{1,2}|100)$/.test(value),
    expected: "a whole number from 0 to 100, or null",
  },
  reforms: {
    isValid: (value) =>
      value === null || ["adopted", "proposed", "repealed"].includes(value),
    expected: "adopted, proposed, repealed or null",
  },
};

async function findInStats(
  findProblems: (stats: Stats) => string[],
): Promise<string[]> {
  const problems = await Promise.all(
    ["ct", "primary"].map(async (pkg) => {
      const allStats: Record<string, Stats> = JSON.parse(
        await fs.readFile(`../${pkg}/data/city-stats.json`, "utf8"),
      );
      return Object.values(allStats).flatMap((stats) =>
        findProblems(stats).map((problem) => `${stats.name}: ${problem}`),
      );
    }),
  );
  return problems.flat();
}

test("city-stats.json has no placeholders left from add-city", async () => {
  const problems = await findInStats((stats) =>
    Object.entries(stats)
      .filter(([, value]) => value?.includes("FILL ME IN"))
      .map(([field]) => `${field} still says "FILL ME IN"`),
  );
  expect(problems).toEqual([]);
});

test("city-stats.json values have the right format", async () => {
  const problems = await findInStats((stats) =>
    Object.entries(stats)
      .filter(
        ([field, value]) =>
          field in VALID_VALUES && !VALID_VALUES[field].isValid(value),
      )
      .map(
        ([field, value]) =>
          `${field} is ${JSON.stringify(value)}, but should be ${VALID_VALUES[field].expected}`,
      ),
  );
  expect(problems).toEqual([]);
});

test("city-stats.json links to the details of every city's reforms", async () => {
  const problems = await findInStats((stats) =>
    stats.reforms && !stats.url
      ? ["url is missing, but the city has reforms"]
      : [],
  );
  expect(problems).toEqual([]);
});
