import type { SearchableCity } from "@prn-parking-lots/shared/src/js/city-ui/citySearch";
import type { DropdownRequest } from "@prn-parking-lots/shared/src/js/city-ui/dropdownUtils";
import { cityIdEntries } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type {
  CityId,
  CityStatsCollection,
} from "@prn-parking-lots/shared/src/js/model/types";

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

export default function createDropdownRequest(
  data: CityStatsCollection<CityStats>,
): DropdownRequest {
  const official: SearchableCity[] = [];
  const community: SearchableCity[] = [];
  cityIdEntries(data).forEach(([id, { name, contribution }]) => {
    if (contribution) {
      community.push(createCity(id, name));
    } else {
      official.push(createCity(id, name));
    }
  });
  return {
    useGroups: true,
    value: [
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
