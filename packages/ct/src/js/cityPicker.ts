import type { CityPickerContents } from "@prn-parking-lots/shared/src/js/header/city-picker/cityPickerContents";
import { cityIdEntries } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { CityStatsCollection } from "@prn-parking-lots/shared/src/js/model/types";

import type { CityStats } from "./types";

export default function createCityPickerContents(
  data: CityStatsCollection<CityStats>,
): CityPickerContents {
  return {
    useGroups: false,
    cities: cityIdEntries(data).map(([id, { name, county }]) => ({
      id,
      name,
      nicknames: [],
      state: { code: "CT", name: "Connecticut" },
      county,
    })),
  };
}
