import { determineArgs } from "./args.ts";
import { writeBoundary } from "./cityBoundaries.ts";
import { findCityId, readCityStats } from "./cityId.ts";
import { readNewShape } from "./newShape.ts";
import { runScript } from "./runScript.ts";
import { updateStreets } from "./streets/streetFiles.ts";

async function main(): Promise<void> {
  const { pkg, cityName } = determineArgs(
    "update-city-boundaries",
    process.argv.slice(2),
  );
  const cityId = findCityId(await readCityStats(pkg), cityName);

  const shape = await readNewShape("city-update.geojson");
  await writeBoundary(pkg, cityId, shape);

  console.log(
    "File updated! Now, " +
      `start the server with 'pnpm -F ${pkg} start' and ` +
      "see if the site is what you expect.",
  );

  // Last, since it can take minutes, and can fail.
  if (pkg === "primary") {
    console.log("Saving the streets around the city, for its link preview...");
    await updateStreets(cityId, shape);
    console.log("Streets saved!");
  }
}

runScript(main);
