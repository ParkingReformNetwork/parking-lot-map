import bootstrapApp from "@prn-parking-lots/shared/src/js/bootstrap";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";

import {
  CITY_BOUNDARIES_GEOJSON,
  CITY_STATS_DATA,
  PARKING_LOT_GEOJSON_MODULES,
} from "./data";
import createDropdownRequest from "./dropdownRequest";
import formatScorecard from "./scorecard";

export default async function initApp(): Promise<void> {
  await bootstrapApp({
    data: {
      stats: CITY_STATS_DATA,
      boundaries: CITY_BOUNDARIES_GEOJSON,
      parkingLots: PARKING_LOT_GEOJSON_MODULES,
    },
    dropdownRequest: createDropdownRequest(CITY_STATS_DATA),
    dropdownText: {
      searchPlaceholder: "Find a town or county",
      noMatches: "No matching towns",
    },
    scorecardFormatter: formatScorecard,
    initialCity: parseCityId("stratford-center"),
  });
}
