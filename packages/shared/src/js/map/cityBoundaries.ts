import { GeoJSON, type LeafletMap, type Polygon } from "leaflet";
import { parseCityId } from "../model/cityId";
import type {
  BaseCityStats,
  City,
  CityBoundaries,
  CityId,
} from "../model/types";
import type { ViewStateManager } from "../state/ViewState";
import { findCityView } from "./freeArea";
import { STYLES } from "./styles";

/** Any further out, a click on a boundary is ignored. */
const MIN_ZOOM_TO_CLICK_BOUNDARY = 8;

/** Draws every city's boundary on the map, and joins it with the city's stats. */
export function createCityBoundaries<T extends BaseCityStats>(
  map: LeafletMap,
  boundaries: CityBoundaries,
  allStats: ReadonlyMap<CityId, T>,
): ReadonlyMap<CityId, City<T>> {
  const cities = new Map<CityId, City<T>>();
  new GeoJSON(boundaries, {
    style() {
      return STYLES.cityBoundaries;
    },
    onEachFeature(feature, boundary: Polygon) {
      const cityId = parseCityId(feature.properties.id as string);
      const stats = allStats.get(cityId);
      if (!stats) {
        throw new Error(`No stats found for city id "${cityId}".`);
      }
      cities.set(cityId, { stats, boundary });
      boundary.on("add", () => {
        boundary.getElement()?.setAttribute("id", cityId);
      });
    },
  }).addTo(map);
  return cities;
}

/** Choose a city when a visitor clicks it, unless they have already zoomed in on it. */
export function setCityOnBoundaryClick(
  viewState: ViewStateManager,
  map: LeafletMap,
  cities: ReadonlyMap<CityId, City<BaseCityStats>>,
): void {
  cities.forEach(({ boundary }, cityId) => {
    boundary.on("click", () => {
      const zoom = map.getZoom();
      if (zoom < MIN_ZOOM_TO_CLICK_BOUNDARY) return;

      const isChosen = viewState.getValue().cityId === cityId;
      if (isChosen && zoom >= findCityView(map, boundary).zoom) return;

      viewState.setValue({ cityId, shouldSnapMap: true });
    });
  });
}
