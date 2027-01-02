import { DomEvent, LeafletMap, TileLayer } from "leaflet";

const MIN_ZOOM = 4;
const MAX_ZOOM = 18;
const BASE_LAYERS = {
  Map: new TileLayer(
    "https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}{r}.png",
    {
      attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
        &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a>
        &copy; <a href="https://www.stadiamaps.com/" target="_blank">Stadia Maps</a>`,
      className: "street-tiles",
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    },
  ),
  Satellite: new TileLayer(
    // At twice the size on a sharp screen, so that people can make out the parked cars.
    `https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}&scale=${window.devicePixelRatio > 1 ? 2 : 1}`,
    {
      attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; Google Maps`,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    },
  ),
};

/** Switches between the map and the satellite images, from the same group as the zoom buttons. */
function addSatelliteButton(map: LeafletMap): void {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "satellite-button";
  button.title = "Satellite images";
  button.ariaPressed = "false";
  button.innerHTML = `<svg aria-hidden="true"><use href="#icon-satellite"></use></svg>`;

  // Otherwise, a quick second click also zooms the map.
  DomEvent.disableClickPropagation(button);
  button.addEventListener("click", () => {
    const showSatellite = !map.hasLayer(BASE_LAYERS.Satellite);
    map.removeLayer(showSatellite ? BASE_LAYERS.Map : BASE_LAYERS.Satellite);
    map.addLayer(showSatellite ? BASE_LAYERS.Satellite : BASE_LAYERS.Map);
    map.getContainer().classList.toggle("is-satellite", showSatellite);
    button.ariaPressed = String(showSatellite);
  });
  map.zoomControl?.getContainer()?.append(button);
}

/**
 * Give the footer its full height before the map has a position, since that decides where the map first goes.
 *
 * Leaflet adds a layer's attribution only once the map has a position. It counts how often each one was added, and shows
 * it once.
 */
function showAttributionEarly(map: LeafletMap, layer: TileLayer): void {
  const attribution = layer.getAttribution();
  if (!attribution) return;
  map.attributionControl?.addAttribution(attribution);
  map.whenReady(() => map.attributionControl?.removeAttribution(attribution));
}

/**
 * Create the initial map object.
 *
 * This sets up the map and satellite layers, attribution, and zoom.
 */
export function createMap(): LeafletMap {
  const map = new LeafletMap("map", {
    layers: [BASE_LAYERS.Map],
    // With whole levels, a city that doesn't quite fit would be drawn at half its size. The zoom buttons still move a
    // whole level.
    zoomSnap: 0.25,
  });
  map.attributionControl?.setPrefix(
    '<a href="https://parkingreform.org/" target="_blank">parkingreform.org</a>',
  );

  showAttributionEarly(map, BASE_LAYERS.Map);

  addSatelliteButton(map);
  return map;
}
