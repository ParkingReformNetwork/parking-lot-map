import {
  determineArgs,
  findCityId,
  readCityStats,
  updateParkingLots,
} from "./base.ts";
import { runScript } from "./runScript.ts";

async function main(): Promise<void> {
  const { pkg, cityName } = determineArgs("update-lots", process.argv.slice(2));
  const cityId = findCityId(await readCityStats(pkg), cityName);

  await updateParkingLots(
    cityId,
    false,
    "parking-lots-update.geojson",
    `packages/${pkg}/data/parking-lots/${cityId}.geojson`,
  );

  console.log(
    "File updated! Now, " +
      `start the server with 'pnpm -F ${pkg} start' and ` +
      "see if the site is what you expect.",
  );
}

runScript(main);
