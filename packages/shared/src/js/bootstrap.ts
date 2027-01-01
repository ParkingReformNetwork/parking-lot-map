import initAbout from "./header/about";
import initCityPicker, {
  type CityPickerText,
} from "./header/city-picker/cityPicker";
import type { CityPickerContents } from "./header/city-picker/cityPickerContents";
import hideFullScreenUnlessEmbedded from "./header/fullScreen";
import subscribeShareLink from "./header/share";

import {
  createCityBoundaries,
  setCityOnBoundaryClick,
} from "./map/cityBoundaries";
import { createMap } from "./map/createMap";
import ParkingLotLoader from "./map/ParkingLotLoader";
import { setCityByMapPosition, subscribeSnapToCity } from "./map/position";

import { cityIdKeys } from "./model/cityId";
import { extractCityIdFromUrl } from "./model/cityUrl";
import type { BaseCityStats, CityId, DataSet } from "./model/types";

import subscribeScorecard, { type ScorecardFormatter } from "./scorecard";
import syncAddressWithCity from "./state/address";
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
  hideFullScreenUnlessEmbedded();
  initAbout();

  const map = createMap();
  exposeTestHooks(map);

  const [cityBoundaries, cityEntries] = createCityBoundaries(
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
