import { GeoJSON, type LeafletMap } from "leaflet";
import { showLotsError } from "../city-ui/scorecard";
import type { CityId, ParkingLotGeoJSONModules } from "../model/types";
import type { ViewStateManager } from "../state/ViewState";
import { STYLES } from "./styles";

function handleLotsToggle(map: LeafletMap, parkingLayer: GeoJSON): void {
  if (window.location.href.indexOf("#lots-toggle") === -1) return;

  const toggle = document.querySelector<HTMLElement>("#lots-toggle");
  if (toggle) {
    toggle.hidden = false;
  }
  document.querySelector("#lots-toggle-off")?.addEventListener("click", () => {
    parkingLayer.removeFrom(map);
  });
  document.querySelector("#lots-toggle-on")?.addEventListener("click", () => {
    parkingLayer.addTo(map);
  });
}

function createParkingLotsLayer(map: LeafletMap): GeoJSON {
  const parkingLayer = new GeoJSON(undefined, {
    style() {
      return STYLES.parkingLots;
    },
  }).addTo(map);
  handleLotsToggle(map, parkingLayer);
  return parkingLayer;
}

/**
 * A lazy and thread-safe loader for the parking lot data.
 */
export default class ParkingLotLoader {
  private layer: GeoJSON;

  private lotsData: ParkingLotGeoJSONModules;

  /** Resolves to whether the city's lots are on the map. Kept once settled, so that each city is requested only once. */
  private results: Map<CityId, Promise<boolean>>;

  constructor(map: LeafletMap, lotsData: ParkingLotGeoJSONModules) {
    this.layer = createParkingLotsLayer(map);
    this.lotsData = lotsData;
    this.results = new Map();
  }

  /** Returns whether the city's lots are on the map. */
  load(cityId: CityId): Promise<boolean> {
    const priorResult = this.results.get(cityId);
    if (priorResult) return priorResult;

    const result = this.tryLoadCity(cityId);
    this.results.set(cityId, result);
    return result;
  }

  subscribe(viewState: ViewStateManager): void {
    viewState.subscribeToCity("load parking lots", async (cityId) => {
      const isLoaded = await this.load(cityId);
      // The visitor may have moved on to another city by now.
      if (isLoaded || viewState.getValue().cityId !== cityId) return;
      showLotsError(cityId);
    });
  }

  private async tryLoadCity(cityId: CityId): Promise<boolean> {
    try {
      await this.loadCity(cityId);
      return true;
    } catch (error) {
      console.error(`Failed to load parking lot data for "${cityId}".`, error);
      return false;
    }
  }

  private async loadCity(cityId: CityId): Promise<void> {
    const loadModule = this.lotsData[`${cityId}.geojson`];
    if (!loadModule) {
      throw new Error(`No parking lot data found for city id "${cityId}".`);
    }
    const data = await loadModule();
    this.layer.addData(data);
    // Ensure the parking lots do not cover the city boundary.
    this.layer.bringToBack();
  }
}
