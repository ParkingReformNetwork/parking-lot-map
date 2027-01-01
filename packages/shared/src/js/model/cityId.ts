import { kebabCase } from "lodash-es";

import type {
  BaseCityStats,
  CityEntry,
  CityEntryCollection,
  CityId,
} from "./types";

export function parseCityId(raw: string): CityId {
  if (!raw) {
    throw new Error("City ID cannot be empty.");
  }
  return raw as CityId;
}

/**
 * Parse the geojson's `Name` property into the city ID.
 *
 * @param jsonCityName: the `Name` property from JSON, e.g. `"My City, AZ"`
 * @return: the city ID, e.g. `st-louis-mo`.
 */
export function parseCityIdFromJson(jsonCityName: string): CityId {
  return parseCityId(kebabCase(jsonCityName));
}

export function cityIdKeys<V>(record: Record<CityId, V>): CityId[] {
  return Object.keys(record) as CityId[];
}

export function cityIdEntries<V>(record: Record<CityId, V>): [CityId, V][] {
  return Object.entries(record) as [CityId, V][];
}

export function getCityEntry<T extends BaseCityStats>(
  cityEntries: CityEntryCollection<T>,
  cityId: CityId,
): CityEntry<T> {
  const entry = cityEntries[cityId];
  if (!entry) {
    throw new Error(`No city entry found for city id "${cityId}".`);
  }
  return entry;
}
