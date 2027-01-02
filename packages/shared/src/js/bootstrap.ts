import initCityPicker, {
  type CityPickerText,
} from "./header/city-picker/cityPicker";
import type { CityPickerContents } from "./header/city-picker/cityPickerContents";

import {
  createCityBoundaries,
  setCityOnBoundaryClick,
} from "./map/cityBoundaries";
import { createMap } from "./map/createMap";
import { fadeOutsideCities } from "./map/outsideCities";
import ParkingLotLoader from "./map/ParkingLotLoader";
import {
  loadLotsByMapPosition,
  setCityByMapPosition,
  subscribeSnapToCity,
  zoomAroundFocus,
} from "./map/position";

import { extractCityIdFromUrl } from "./model/cityUrl";
import type { BaseCityStats, CityId, DataSet } from "./model/types";

import initAbout from "./page-buttons/about";
import initFullScreenLink from "./page-buttons/fullScreen";
import initShareButton from "./page-buttons/share";

import subscribeScorecard, { type ScorecardFormatter } from "./scorecard";
import syncAddressWithCity from "./state/address";
import { initViewState } from "./state/ViewState";
import exposeTestHooks from "./testHooks";

interface Args<T extends BaseCityStats> {
  data: DataSet<T>;
  /** Shown when the URL has no city, or one that isn't on the map. */
  defaultCity: CityId;
  cityPickerContents: CityPickerContents;
  cityPickerText: CityPickerText;
  scorecardFormatter: ScorecardFormatter<T>;
}

export default async function bootstrapApp<T extends BaseCityStats>(
  args: Args<T>,
): Promise<void> {
  initAbout();

  const map = createMap();
  exposeTestHooks(map);

  const cities = createCityBoundaries(
    map,
    args.data.boundaries,
    args.data.stats,
  );
  fadeOutsideCities(map, args.data.boundaries);
  const parkingLotLoader = new ParkingLotLoader(map, args.data.parkingLots);

  const cityIds = [...cities.keys()];
  const viewState = initViewState(
    cityIds,
    extractCityIdFromUrl(window.location.href),
    args.defaultCity,
  );

  initCityPicker(args.cityPickerContents, args.cityPickerText, viewState);
  subscribeScorecard(viewState, cities, args.scorecardFormatter);
  initShareButton(viewState);
  initFullScreenLink(viewState);
  syncAddressWithCity(viewState, cityIds);
  // After the score card, whose height depends on the city, and the full-screen link, which makes the column of buttons
  // taller. The map keeps clear of both.
  subscribeSnapToCity(viewState, map, cities);
  parkingLotLoader.subscribe(viewState);

  setCityOnBoundaryClick(viewState, map, cities);
  setCityByMapPosition(viewState, map, cities);
  zoomAroundFocus(viewState, map, cities);
  loadLotsByMapPosition(map, cities, parkingLotLoader);

  viewState.initialize();

  // There have been some issues on Safari with the map only rendering the top 20%
  // on the first page load. This is meant to address that.
  map.invalidateSize();
}
