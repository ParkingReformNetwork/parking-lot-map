import type { CityPickerContents } from "@prn-parking-lots/shared/src/js/header/city-picker/cityPickerContents";
import type { SearchableCity } from "@prn-parking-lots/shared/src/js/header/city-picker/citySearch";
import type { CityId } from "@prn-parking-lots/shared/src/js/model/types";

import { NICKNAMES, STATE_NAMES } from "./searchTerms";
import type { CityStats } from "./types";

function createCity(id: CityId, name: string): SearchableCity {
  const code = name.split(", ")[1];
  return {
    id,
    name,
    nicknames: NICKNAMES[id] ?? [],
    state: { code, name: STATE_NAMES[code] },
  };
}

export default function createCityPickerContents(
  data: ReadonlyMap<CityId, CityStats>,
): CityPickerContents {
  const official: SearchableCity[] = [];
  const community: SearchableCity[] = [];
  data.forEach(({ name, maintainerEmail }, id) => {
    if (maintainerEmail) {
      community.push(createCity(id, name));
    } else {
      official.push(createCity(id, name));
    }
  });
  return {
    useGroups: true,
    groups: [
      {
        label: "Official maps",
        cities: official,
      },
      {
        label: "Community maps",
        cities: community,
      },
    ],
  };
}
