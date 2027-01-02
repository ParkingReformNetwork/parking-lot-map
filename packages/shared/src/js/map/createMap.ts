import { LayersControl, LeafletMap, TileLayer } from "leaflet";

const MIN_ZOOM = 4;
const MAX_ZOOM = 18;
const BASE_LAYERS = {
  "High contrast": new TileLayer(
    "https://tiles.stadiamaps.com/tiles/stamen_toner_lite/{z}/{x}/{y}{r}.png",
    {
      attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
        &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a>
        &copy; <a href="https://www.stadiamaps.com/" target="_blank">Stadia Maps</a>
        &copy; <a href="https://www.stamen.com/" target="_blank">Stamen Design</a>`,
      subdomains: "abcd",
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    },
  ),
  "Google Maps": new TileLayer(
    "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
    {
      attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; Google Maps`,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    },
  ),
};

function addLayersControl(map: LeafletMap): void {
  const control = new LayersControl(BASE_LAYERS).addTo(map);

  // Leaflet opens the menu as soon as a finger touches the icon, so lifting the finger then chooses the layer under it.
  // Without this event, the menu opens on the click instead. Remove this once Leaflet has
  // https://github.com/Leaflet/Leaflet/pull/10834.
  control.getContainer()?.addEventListener(
    "pointerenter",
    (e) => {
      if (e.pointerType === "touch") e.stopImmediatePropagation();
    },
    { capture: true },
  );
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
 * This sets up Google Maps vs. High contrast, attribution, and zoom.
 */
export function createMap(): LeafletMap {
  const map = new LeafletMap("map", {
    layers: [BASE_LAYERS["High contrast"]],
    // With whole levels, a city that doesn't quite fit would be drawn at half its size. The zoom buttons still move a
    // whole level.
    zoomSnap: 0.25,
  });
  map.attributionControl?.setPrefix(
    '<a href="https://parkingreform.org/" target="_blank">parkingreform.org</a>',
  );

  showAttributionEarly(map, BASE_LAYERS["High contrast"]);

  addLayersControl(map);
  return map;
}
