import { keyByFileName } from "@prn-parking-lots/shared/src/js/model/keyByFileName";
import type {
  CityBoundaries,
  CityStatsCollection,
  ParkingLotGeoJSONModules,
} from "@prn-parking-lots/shared/src/js/model/types";
import type { Feature, Geometry } from "geojson";
import UNTYPED_CITY_STATS_DATA from "../../data/city-stats.json" with {
  type: "json",
};
import type { CityStats } from "./types";

// Without `satisfies`, TypeScript checks no city, since the JSON's keys are not `CityId`s.
const CITY_STATS_DATA: CityStatsCollection<CityStats> =
  UNTYPED_CITY_STATS_DATA satisfies Record<string, CityStats>;

// @ts-expect-error TypeScript doesn't understand GeoJSON.
import UNTYPED_CITY_BOUNDARIES_GEOJSON from "../../data/city-boundaries.geojson" with {
  type: "json",
};

const CITY_BOUNDARIES_GEOJSON: CityBoundaries = UNTYPED_CITY_BOUNDARIES_GEOJSON;

const PARKING_LOT_GEOJSON_MODULES: ParkingLotGeoJSONModules = keyByFileName(
  import.meta.glob<Feature<Geometry>>("../../data/parking-lots/*.geojson", {
    import: "default",
  }),
);

export {
  CITY_BOUNDARIES_GEOJSON,
  CITY_STATS_DATA,
  PARKING_LOT_GEOJSON_MODULES,
};
