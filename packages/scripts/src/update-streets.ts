import { setTimeout as sleep } from "node:timers/promises";

import { runScript } from "./runScript.ts";
import { findOutdatedCities, updateStreets } from "./streets/streetFiles.ts";

/** Others share the server. */
const PAUSE_BETWEEN_CITIES_MS = 5_000;

async function main(): Promise<void> {
  const outdated = await findOutdatedCities();
  if (outdated.length === 0) {
    console.log("Every city has its streets, so there is nothing to get.");
    return;
  }
  console.log(`Getting the streets of ${outdated.length} cities.`);
  for (const [i, { cityId, boundary }] of outdated.entries()) {
    if (i > 0) await sleep(PAUSE_BETWEEN_CITIES_MS);
    await updateStreets(cityId, boundary);
    console.log(`Saved ${cityId} (${i + 1} of ${outdated.length})`);
  }
}

runScript(main);
