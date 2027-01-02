import type { CityStats as CtCityStats } from "@prn-parking-lots/ct/src/js/types.ts";
import type { CityStats as PrimaryCityStats } from "@prn-parking-lots/primary/src/js/types.ts";
import type { CityId } from "@prn-parking-lots/shared/src/js/model/types.ts";
import { determineArgs, type Pkg } from "./args.ts";
import { writeBoundary } from "./cityBoundaries.ts";
import { compareIds, createCityId, readCityStats } from "./cityId.ts";
import { readJson, writeJson } from "./json.ts";
import { readNewShape } from "./newShape.ts";
import { writeParkingLots } from "./parkingLots.ts";
import { runScript } from "./runScript.ts";
import { updateStreets } from "./streets/streetFiles.ts";

// Text in every field, even a number's, so that it can say what to fill in.
type Placeholders<T> = Record<keyof T, string>;

function buildPrimaryEntry(cityName: string): Placeholders<PrimaryCityStats> {
  return {
    name: cityName,
    percentage: "FILL ME IN without quotes, e.g. 23",
    cityType: "FILL ME IN with core, principal, or suburb",
    population: "FILL ME IN without quotes, e.g. 346824",
    urbanizedAreaPopulation: "FILL ME IN without quotes, e.g. 13200998",
    parkingScore:
      "FILL ME IN without quotes, e.g. 53. If not relevant, set to null",
    reforms:
      "FILL ME IN by copying the reforms of another city. The status is adopted, proposed, or repealed, and the url links to the details. If none apply, remove the quotes and set to null",
    maintainerEmail:
      "FILL ME IN with the email of the contributor. If it's an official map, remove the quotes and set to null",
  };
}

function buildCtEntry(cityName: string): Placeholders<CtCityStats> {
  return {
    name: cityName,
    percentage: "FILL ME IN without quotes, e.g. 23",
    population: "FILL ME IN without quotes, e.g. 346824",
    transitStation:
      "FILL ME IN with the transit station name. If none, remove the quotes and set to null",
    county: "FILL ME IN, e.g. Hartford County",
  };
}

async function addScoreCard(
  pkg: Pkg,
  cityId: CityId,
  newEntry: Record<string, string>,
): Promise<void> {
  const filePath = `packages/${pkg}/data/city-stats.json`;
  const originalData = await readJson<Record<string, unknown>>(
    filePath,
    "score card",
  );

  originalData[cityId] = newEntry;

  const sortedData: Record<string, unknown> = {};
  for (const key of Object.keys(originalData).sort(compareIds)) {
    sortedData[key] = originalData[key];
  }

  await writeJson(filePath, sortedData);
}

async function main(): Promise<void> {
  const { pkg, cityName } = determineArgs("add-city", process.argv.slice(2));
  const cityId = createCityId(await readCityStats(pkg), cityName);

  // Read both files before writing, so that a bad one leaves nothing half added.
  const parkingLots = await readNewShape("parking-lots-update.geojson");
  const boundary = await readNewShape("city-update.geojson");

  await writeParkingLots(pkg, cityId, parkingLots);
  await writeBoundary(pkg, cityId, boundary);

  if (pkg === "ct") {
    await addScoreCard(pkg, cityId, buildCtEntry(cityName));
  } else {
    await addScoreCard(pkg, cityId, buildPrimaryEntry(cityName));
  }

  console.log(
    `Almost done! Now, fill in the score card values in packages/${pkg}/data/city-stats.json. ` +
      `Then, run 'pnpm fmt'. Then, start the server with 'pnpm -F ${pkg} start' to see if ` +
      "the site is what you expect.",
  );

  // Last, since it can take minutes, and can fail.
  if (pkg === "primary") {
    console.log("Saving the streets around the city, for its link preview...");
    await updateStreets(cityId, boundary);
    console.log("Streets saved!");
  }
}

runScript(main);
