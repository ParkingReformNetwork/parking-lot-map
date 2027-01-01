import initCityPicker, { type CityPickerText } from "./city-ui/cityPicker";
import type { CityPickerContents } from "./city-ui/cityPickerContents";
import subscribeScorecard, {
  type ScorecardFormatter,
} from "./city-ui/scorecard";

import initAbout from "./layout/about";
import syncAddressWithCity from "./layout/address";
import maybeDisableFullScreenIcon from "./layout/iframe";
import { createMap } from "./layout/map";
import subscribeShareLink from "./layout/share";
import {
  createCitiesLayer,
  setCityOnBoundaryClick,
} from "./map-layers/citiesLayer";
import ParkingLotLoader from "./map-layers/ParkingLotLoader";
import { setCityByMapPosition, subscribeSnapToCity } from "./mapPosition";

import { cityIdKeys, extractCityIdFromUrl } from "./model/cityId";
import type { BaseCityStats, CityId, DataSet } from "./model/types";

import { initViewState } from "./state/ViewState";
import exposeTestHooks from "./testHooks";

interface Args<T extends BaseCityStats> {
  data: DataSet<T>;
  initialCity: CityId;
  cityPickerContents: CityPickerContents;
  cityPickerText: CityPickerText;
  scorecardFormatter: ScorecardFormatter<T>;
}

export default async function bootstrapApp<T extends BaseCityStats>(
  args: Args<T>,
): Promise<void> {
  maybeDisableFullScreenIcon();
  initAbout();

  const map = createMap();
  exposeTestHooks(map);

  const [cityBoundaries, cityEntries] = createCitiesLayer(
    map,
    args.data.boundaries,
    args.data.stats,
  );
  const parkingLotLoader = new ParkingLotLoader(map, args.data.parkingLots);

  const initialCityId = extractCityIdFromUrl(window.location.href);
  const cityIds = cityIdKeys(cityEntries);
  const viewState = initViewState(cityIds, initialCityId, args.initialCity);

  initCityPicker(args.cityPickerContents, args.cityPickerText, viewState);
  subscribeScorecard(viewState, cityEntries, args.scorecardFormatter);
  subscribeShareLink(viewState);
  syncAddressWithCity(viewState, cityIds);
  subscribeSnapToCity(viewState, map, cityEntries);
  parkingLotLoader.subscribe(viewState);

  setCityOnBoundaryClick(viewState, map, cityBoundaries);
  setCityByMapPosition(viewState, map, cityEntries, parkingLotLoader);

  viewState.initialize();

  // There have been some issues on Safari with the map only rendering the top 20%
  // on the first page load. This is meant to address that.
  map.invalidateSize();
}
