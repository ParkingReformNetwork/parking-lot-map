import type { CityPickerContents } from "@prn-parking-lots/shared/src/js/header/city-picker/cityPickerContents";
import type { CityId } from "@prn-parking-lots/shared/src/js/model/types";

import type { CityStats } from "./types";

export default function createCityPickerContents(
  data: ReadonlyMap<CityId, CityStats>,
): CityPickerContents {
  return {
    useGroups: false,
    cities: [...data].map(([id, { name, county }]) => ({
      id,
      name,
      nicknames: [],
      state: { code: "CT", name: "Connecticut" },
      county,
    })),
  };
}
