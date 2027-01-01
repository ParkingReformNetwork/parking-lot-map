import {
  keyByCityId,
  keyByFileName,
} from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { DataSet } from "@prn-parking-lots/shared/src/js/model/types";
import type { Feature, Geometry } from "geojson";
import boundaries from "../../data/city-boundaries.geojson" with {
  type: "json",
};
import stats from "../../data/city-stats.json" with { type: "json" };
import type { CityStats } from "./types";

export const DATA_SET: DataSet<CityStats> = {
  stats: keyByCityId<CityStats>(stats),
  boundaries,
  parkingLots: keyByFileName(
    import.meta.glob<Feature<Geometry>>("../../data/parking-lots/*.geojson", {
      import: "default",
    }),
  ),
};
