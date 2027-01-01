import { determineArgs } from "./args.ts";
import { findCityId, readCityStats } from "./cityId.ts";
import { readNewShape } from "./newShape.ts";
import { writeParkingLots } from "./parkingLots.ts";
import { runScript } from "./runScript.ts";

async function main(): Promise<void> {
  const { pkg, cityName } = determineArgs("update-lots", process.argv.slice(2));
  const cityId = findCityId(await readCityStats(pkg), cityName);

  const shape = await readNewShape("parking-lots-update.geojson");
  await writeParkingLots(pkg, cityId, shape);

  console.log(
    "File updated! Now, " +
      `start the server with 'pnpm -F ${pkg} start' and ` +
      "see if the site is what you expect.",
  );
}

runScript(main);
