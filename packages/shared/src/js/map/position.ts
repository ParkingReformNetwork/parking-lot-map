import type { LatLng, LeafletMap, Point, Polygon } from "leaflet";
import { getCity } from "../model/cityId";
import type { BaseCityStats, City, CityId } from "../model/types";
import type { ViewStateManager } from "../state/ViewState";
import { findCityView, findFocus } from "./freeArea";
import type ParkingLotLoader from "./ParkingLotLoader";

/**
 * The furthest out that parking lots can be seen. Any further, even the largest downtown is so small that its boundary
 * line covers all of them.
 */
const MIN_ZOOM_TO_LOAD_LOTS = 9;

function snapToCity(map: LeafletMap, boundary: Polygon): void {
  const { top, right, bottom, left } = findCityView(map, boundary).padding;
  // Move only once, since Leaflet may animate it, and the map's position can't be relied on until that ends.
  map.fitBounds(boundary.getBounds(), {
    paddingTopLeft: [left, top],
    paddingBottomRight: [right, bottom],
  });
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

function findChosenCityFocus(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): Point {
  const { cityId } = viewState.getValue();
  return findFocus(map, getCity(cities, cityId).boundary);
}

/**
 * Change the city to whatever is in the middle of the free area.
 *
 * *Rejected: the middle of the map, because a neighbor can be closer to it than the city that was just chosen.*
 */
export function setCityByMapPosition(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): void {
  map.on("moveend", () => {
    const cityId = findCentralCity(
      map.containerPointToLatLng(findChosenCityFocus(viewState, map, cities)),
      findCitiesInView(map, cities),
    );
    if (cityId) viewState.setValue({ cityId, shouldSnapMap: false });
  });
}

/**
 * Make the zoom buttons and the keyboard zoom around the middle of the free area.
 *
 * Leaflet zooms around the middle of the map, which would push the chosen city off the screen after a few clicks. Both
 * call `setZoom()`, and Leaflet has no option for where it zooms.
 */
export function zoomAroundFocus(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): void {
  map.setZoom = (zoom, options) =>
    map.setZoomAround(
      findChosenCityFocus(viewState, map, cities),
      zoom,
      options,
    );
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
