import type { LatLng, LeafletMap, Polygon } from "leaflet";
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

interface CityCenter {
  cityId: CityId;
  center: LatLng;
}

function findCitiesInView(
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): CityCenter[] {
  const view = map.getBounds();
  return [...cities]
    .map(([cityId, { boundary }]) => ({ cityId, bounds: boundary.getBounds() }))
    .filter(({ bounds }) => view.intersects(bounds))
    .map(({ cityId, bounds }) => ({ cityId, center: bounds.getCenter() }));
}

/** Returns the city closest to `center`, or `null` if there are no cities. */
export function findCentralCity(
  center: LatLng,
  cities: CityCenter[],
): CityId | null {
  const distances = cities.map((city) => center.distanceTo(city.center));
  const closest = cities[distances.indexOf(Math.min(...distances))];
  return closest?.cityId ?? null;
}

/** Change the city to whatever is in the center of the map. */
export function setCityByMapPosition(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): void {
  map.on("moveend", () => {
    const cityId = findCentralCity(
      map.getBounds().getCenter(),
      findCitiesInView(map, cities),
    );
    if (cityId) viewState.setValue({ cityId, shouldSnapMap: false });
  });
}

/**
 * Load the parking lots of every city in view, chosen or not, once they are large enough to see.
 *
 * The chosen city's are loaded at any zoom, by `ParkingLotLoader.subscribe()`.
 */
export function loadLotsByMapPosition(
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
  parkingLotLoader: ParkingLotLoader,
): void {
  map.on("moveend", () => {
    if (map.getZoom() < MIN_ZOOM_TO_LOAD_LOTS) return;
    findCitiesInView(map, cities).forEach(({ cityId }) => {
      void parkingLotLoader.load(cityId);
    });
  });
}
