import bootstrapApp from "@prn-parking-lots/shared/src/js/bootstrap";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";

import createCityPickerContents from "./cityPicker";
import { DATA_SET } from "./data";
import formatScorecard from "./scorecard";

const ALL_DISTRICTS = [...DATA_SET.stats.values()];

export default async function initApp(): Promise<void> {
  await bootstrapApp({
    data: DATA_SET,
    cityPickerContents: createCityPickerContents(DATA_SET.stats),
    cityPickerText: {
      searchPlaceholder: "Find a town or county",
      noMatches: "No matching towns",
    },
    scorecardFormatter: (stats) => formatScorecard(stats, ALL_DISTRICTS),
    defaultCity: parseCityId("stratford-center"),
  });
}
