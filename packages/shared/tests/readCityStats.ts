import fs from "node:fs/promises";
import type { BaseCityStats, CityStatsCollection } from "../src/js/model/types";

/** Reads the data of the app whose tests are running. */
export async function readCityStats(): Promise<
  CityStatsCollection<BaseCityStats>
> {
  const raw = await fs.readFile("data/city-stats.json");
  return JSON.parse(raw.toString()) as CityStatsCollection<BaseCityStats>;
}
