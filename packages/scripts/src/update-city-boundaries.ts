import {
  determineArgs,
  findCityId,
  readCityStats,
  updateCoordinates,
} from "./base.ts";
import { runScript } from "./runScript.ts";

async function main(): Promise<void> {
  const { pkg, cityName } = determineArgs(
    "update-city-boundaries",
    process.argv.slice(2),
  );
  const cityId = findCityId(await readCityStats(pkg), cityName);

  await updateCoordinates(
    cityId,
    false,
    `packages/${pkg}/data/city-boundaries.geojson`,
    "city-update.geojson",
  );

  console.log(
    "File updated! Now, " +
      `start the server with 'pnpm -F ${pkg} start' and ` +
      "see if the site is what you expect.",
  );
}

runScript(main);
