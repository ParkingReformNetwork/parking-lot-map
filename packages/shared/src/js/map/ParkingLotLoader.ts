import { GeoJSON, type LeafletMap } from "leaflet";
import type { CityId, ParkingLotImports } from "../model/types";
import { showLotsError } from "../scorecard";
import type { ViewStateManager } from "../state/ViewState";
import { STYLES } from "./styles";

function createParkingLotsLayer(map: LeafletMap): GeoJSON {
  // In a pane of its own, below the boundaries, because the whole pane blends with the map's background.
  const pane = "parkingLots";
  map.createPane(pane);
  return new GeoJSON(undefined, {
    pane,
    style() {
      return STYLES.parkingLots;
    },
  }).addTo(map);
}

/**
 * A lazy and thread-safe loader for the parking lot data.
 */
export default class ParkingLotLoader {
  private layer: GeoJSON;

  private lotsData: ParkingLotImports;

  /** Resolves to whether the city's lots are on the map. Kept once settled, so that each city is requested only once. */
  private results: Map<CityId, Promise<boolean>>;

  constructor(map: LeafletMap, lotsData: ParkingLotImports) {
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
    const importLots = this.lotsData.get(cityId);
    if (!importLots) {
      throw new Error(`No parking lot data found for city id "${cityId}".`);
    }
    const data = await importLots();
    this.layer.addData(data);
  }
}
