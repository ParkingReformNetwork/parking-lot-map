import bootstrapApp from "@prn-parking-lots/shared/src/js/bootstrap";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";

import createCityPickerContents from "./cityPicker";
import {
  CITY_BOUNDARIES_GEOJSON,
  CITY_STATS_DATA,
  PARKING_LOT_GEOJSON_MODULES,
} from "./data";
import formatScorecard from "./scorecard";

export default async function initApp(): Promise<void> {
  await bootstrapApp({
    data: {
      stats: CITY_STATS_DATA,
      boundaries: CITY_BOUNDARIES_GEOJSON,
      parkingLots: PARKING_LOT_GEOJSON_MODULES,
    },
    cityPickerContents: createCityPickerContents(CITY_STATS_DATA),
    cityPickerText: {
      searchPlaceholder: "Find a town or county",
      noMatches: "No matching towns",
    },
    scorecardFormatter: formatScorecard,
    initialCity: parseCityId("stratford-center"),
  });
}
