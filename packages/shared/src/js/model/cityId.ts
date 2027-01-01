import type { BaseCityStats, City, CityId } from "./types";

export function parseCityId(raw: string): CityId {
  if (!raw) {
    throw new Error("City ID cannot be empty.");
  }
  return raw as CityId;
}

export function keyByCityId<T>(
  record: Record<string, T>,
): ReadonlyMap<CityId, T> {
  return new Map(
    Object.entries(record).map(([id, value]) => [parseCityId(id), value]),
  );
}

/** For `import.meta.glob()`, whose keys are paths like `../data/st-louis-mo.geojson`. */
export function keyByFileName<T>(
  modules: Record<string, T>,
): ReadonlyMap<CityId, T> {
  return new Map(
    Object.entries(modules).map(([path, module]) => [
      parseCityId(path.slice(path.lastIndexOf("/") + 1, path.lastIndexOf("."))),
      module,
    ]),
  );
}

export function getCity<T extends BaseCityStats>(
  cities: ReadonlyMap<CityId, City<T>>,
  cityId: CityId,
): City<T> {
  const city = cities.get(cityId);
  if (!city) {
    throw new Error(`No city found for city id "${cityId}".`);
  }
  return city;
}
