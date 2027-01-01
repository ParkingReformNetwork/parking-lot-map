import {
  keyByCityId,
  parseCityId,
} from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type {
  BaseCityStats,
  CityId,
} from "@prn-parking-lots/shared/src/js/model/types.ts";
import { kebabCase } from "lodash-es";

import type { Pkg } from "./args.ts";
import { readJson } from "./json.ts";

export async function readCityStats(
  pkg: Pkg,
): Promise<ReadonlyMap<CityId, BaseCityStats>> {
  const stats = await readJson<Record<string, BaseCityStats>>(
    `packages/${pkg}/data/city-stats.json`,
    "score card",
  );
  return keyByCityId(stats);
}

export function findCityId(
  stats: ReadonlyMap<CityId, BaseCityStats>,
  cityName: string,
): CityId {
  const match = [...stats].find(([, { name }]) => name === cityName);
  if (!match) {
    throw new Error(
      `'${cityName}' is not on the map. Use the name exactly as the map shows it, or 'add-city' for a new city.`,
    );
  }
  return match[0];
}

export function createCityId(
  stats: ReadonlyMap<CityId, BaseCityStats>,
  cityName: string,
): CityId {
  const newId = parseCityId(kebabCase(cityName));
  // An ID can differ from what its name would give, so check both.
  const match = [...stats].find(
    ([id, { name }]) => id === newId || name === cityName,
  );
  if (match) {
    const [id, { name }] = match;
    throw new Error(
      `'${name}' is already on the map, with the ID '${id}'. To change it, use 'update-lots' or 'update-city-boundaries'.`,
    );
  }
  return newId;
}

export function compareIds(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}
