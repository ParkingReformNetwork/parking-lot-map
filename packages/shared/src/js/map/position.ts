import type { LeafletMap, Polygon } from "leaflet";
import { getCity } from "../model/cityId";
import type { BaseCityStats, City, CityId } from "../model/types";
import type { ViewStateManager } from "../state/ViewState";
import type ParkingLotLoader from "./ParkingLotLoader";

/**
 * The furthest out that parking lots can be seen. Any further, even the largest downtown is so small that its boundary
 * line covers all of them.
 */
const MIN_ZOOM_TO_LOAD_LOTS = 9;

/**
 * Centers view to city, but translated down to account for the top UI elements.
 */
function snapToCity(map: LeafletMap, boundary: Polygon): void {
  const bounds = boundary.getBounds();
  const zoom = map.getBoundsZoom(bounds);
  const translateYPx = -40;
  const translatedCenterPoint = map
    .project(bounds.getCenter(), zoom)
    .add([0, translateYPx]);
  // Move only once, since Leaflet may animate it, and the map's position can't be relied on until that ends.
  map.setView(map.unproject(translatedCenterPoint, zoom), zoom);
}

export function subscribeSnapToCity(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): void {
  viewState.subscribe("snap to city", (state) => {
    if (!state.shouldSnapMap) return;
    snapToCity(map, getCity(cities, state.cityId).boundary);
  });
}

/**
 * Change the city to whatever is in the center of the map.
 *
 * Regardless of if the city is chosen, ensure its parking lots are loaded when in view and large enough to see. The
 * chosen city's are loaded at any zoom, by `ParkingLotLoader.subscribe()`.
 */
export function setCityByMapPosition(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
  parkingLotLoader: ParkingLotLoader,
): void {
  map.on("moveend", () => {
    const shouldLoadLots = map.getZoom() >= MIN_ZOOM_TO_LOAD_LOTS;
    let centralCityDistance: number | null = null;
    let centralCity: CityId | null = null;
    cities.forEach(({ boundary }, cityId) => {
      const bounds = boundary.getBounds();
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
