import type {
  Feature,
  FeatureCollection,
  Geometry,
  MultiPolygon as MultiPolygonGeometry,
  Polygon as PolygonGeometry,
} from "geojson";
import type { Polygon } from "leaflet";

/**
 * The slugified ID, e.g. `st-louis-mo` or `hartford`.
 * (The state code is missing for state-specific maps like CT.)
 * Branded so that only `parseCityId()` can mint one, keeping unvalidated
 * strings from flowing into city lookups.
 */
export type CityId = string & { readonly __brand: "CityId" };

export interface BaseCityStats {
  name: string;
  percentage: number;
  population: number;
}

export interface City<T extends BaseCityStats> {
  stats: T;
  boundary: Polygon;
}

export type CityBoundaries = FeatureCollection<
  PolygonGeometry | MultiPolygonGeometry,
  { id: string }
>;

/** Each city's parking lots are their own file, which is downloaded when its function is called. */
export type ParkingLotImports = ReadonlyMap<
  CityId,
  () => Promise<Feature<Geometry>>
>;

export interface DataSet<T extends BaseCityStats> {
  stats: ReadonlyMap<CityId, T>;
  boundaries: CityBoundaries;
  parkingLots: ParkingLotImports;
}
