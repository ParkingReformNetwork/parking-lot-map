import type { LeafletMap, Polygon } from "leaflet";
import type ParkingLotLoader from "./map-layers/ParkingLotLoader";
import { cityIdEntries, getCityEntry } from "./model/cityId";
import type { BaseCityStats, CityEntryCollection, CityId } from "./model/types";
import type { ViewStateManager } from "./state/ViewState";

/**
 * Zoomed out further than this, a downtown is so small that its boundary line covers most of its parking lots, while
 * enough cities are in view to download most of the data, above all in Connecticut.
 */
const MIN_ZOOM_TO_LOAD_LOTS = 11;

/**
 * Centers view to city, but translated down to account for the top UI elements.
 */
function snapToCity(map: LeafletMap, layer: Polygon): void {
  const bounds = layer.getBounds();
  const zoom = map.getBoundsZoom(bounds);
  const translateYPx = -40;
  const translatedCenterPoint = map
    .project(bounds.getCenter(), zoom)
    .add([0, translateYPx]);
  // Move only once, since Leaflet may animate it, and the map's position can't be relied on until that ends.
  map.setView(map.unproject(translatedCenterPoint, zoom), zoom);
}

export function subscribeSnapToCity<T extends BaseCityStats>(
  viewState: ViewStateManager,
  map: LeafletMap,
  cityEntries: CityEntryCollection<T>,
): void {
  viewState.subscribe("snap to city", (state) => {
    if (!state.shouldSnapMap) return;
    snapToCity(map, getCityEntry(cityEntries, state.cityId).layer);
  });
}

/**
 * Change the city to whatever is in the center of the map.
 *
 * Regardless of if the city is chosen, ensure its parking lots are loaded when in view and large enough to see. The
 * chosen city's are loaded at any zoom, by `ParkingLotLoader.subscribe()`.
 */
export function setCityByMapPosition<T extends BaseCityStats>(
  viewState: ViewStateManager,
  map: LeafletMap,
  cityEntries: CityEntryCollection<T>,
  parkingLotLoader: ParkingLotLoader,
): void {
  map.on("moveend", () => {
    const shouldLoadLots = map.getZoom() >= MIN_ZOOM_TO_LOAD_LOTS;
    let centralCityDistance: number | null = null;
    let centralCity: CityId | null = null;
    cityIdEntries(cityEntries).forEach(([cityId, scorecard]) => {
      const bounds = scorecard.layer.getBounds();
      if (!map.getBounds().intersects(bounds)) return;
      if (shouldLoadLots) void parkingLotLoader.load(cityId);

      const distance = map
        .getBounds()
        .getCenter()
        .distanceTo(bounds.getCenter());
      if (!centralCityDistance || distance < centralCityDistance) {
        centralCityDistance = distance;
        centralCity = cityId;
      }
    });
    if (centralCity) {
      viewState.setValue({ cityId: centralCity, shouldSnapMap: false });
    }
  });
}
