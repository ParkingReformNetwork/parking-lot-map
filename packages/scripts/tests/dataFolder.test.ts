import fs from "node:fs/promises";
import { expect, test } from "@playwright/test";
import {
  NICKNAMES,
  STATE_NAMES,
} from "@prn-parking-lots/primary/src/js/searchTerms.ts";
import type { CityBoundaries } from "@prn-parking-lots/shared/src/js/model/types.ts";

import { compareIds } from "../src/cityId";
import { isUpToDate } from "../src/streets/streetFiles";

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

test("every primary city has the streets around its boundary", async () => {
  const { features }: CityBoundaries = JSON.parse(
    await fs.readFile("../primary/data/city-boundaries.geojson", "utf8"),
  );
  const fileNames = features.map(
    ({ properties }) => `${properties.id}.geojson`,
  );
  const folder = "../primary/data/streets";
  expect((await fs.readdir(folder)).sort()).toEqual(fileNames.sort());

  const isCurrent = await Promise.all(
    features.map(async ({ properties, geometry }) =>
      isUpToDate(
        JSON.parse(
          await fs.readFile(`${folder}/${properties.id}.geojson`, "utf8"),
        ),
        geometry,
      ),
    ),
  );
  const outdated = features
    .filter((_, i) => !isCurrent[i])
    .map(({ properties }) => properties.id);
  expect(outdated, "Run `pnpm -F scripts update-streets`").toEqual([]);
});

async function readPrimaryStats(): Promise<Record<string, { name: string }>> {
  return JSON.parse(
    await fs.readFile("../primary/data/city-stats.json", "utf8"),
  );
}

test("every primary city's name ends with the code of a known state", async () => {
  const names = Object.values(await readPrimaryStats()).map(({ name }) => name);
  const unknown = names.filter(
    (name) => !((name.split(", ")[1] ?? "") in STATE_NAMES),
  );
  expect(unknown).toEqual([]);
});

test("every nickname belongs to a city on the map", async () => {
  const stats = await readPrimaryStats();
  const unknown = Object.keys(NICKNAMES).filter((id) => !(id in stats));
  expect(unknown).toEqual([]);
});

type Stats = Record<string, unknown>;

const isBetween = (value: unknown, min: number, max: number) =>
  typeof value === "number" && value >= min && value <= max;

const COUNT = {
  isValid: (value: unknown) => Number.isInteger(value) && Number(value) > 0,
  expected: "a whole number above 0, e.g. 498715",
};

const VALID_VALUES: Record<
  string,
  { isValid: (value: unknown) => boolean; expected: string }
> = {
  percentage: {
    isValid: (value) => isBetween(value, 0, 100),
    expected: "a number from 0 to 100, e.g. 26",
  },
  population: COUNT,
  urbanizedAreaPopulation: COUNT,
  cityType: {
    isValid: (value) =>
      ["core", "principal", "suburb"].includes(value as string),
    expected: "core, principal or suburb",
  },
  parkingScore: {
    isValid: (value) =>
      value === null || (Number.isInteger(value) && isBetween(value, 0, 100)),
    expected: "a whole number from 0 to 100, or null",
  },
  reforms: {
    isValid: (value) =>
      value === null ||
      ["adopted", "proposed", "repealed"].includes(
        (value as { status: string }).status,
      ),
    expected: "null, or have the status adopted, proposed or repealed",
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
      .filter(([, value]) => String(value).includes("FILL ME IN"))
      .map(([field]) => `${field} still says "FILL ME IN"`),
  );
  expect(problems).toEqual([]);
});

test("city-stats.json values are in range", async () => {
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
