/** Fades the streets outside every city, since the score card's percentage doesn't count them. */
import { type LeafletMap, Polygon, SVG } from "leaflet";
import type { CityBoundaries } from "../model/types";
import { STYLES } from "./styles";

/** Any further out, the boundaries are only how a visitor finds the cities, so they stay red and nothing fades. */
const MIN_ZOOM_TO_FADE = 12;

type Ring = [lat: number, lng: number][];

/** To the latitudes where the map's tiles end. */
const WORLD: Ring = [
  [-85, -180],
  [-85, 180],
  [85, 180],
  [85, -180],
];

/** Returns the outline of the world, and a hole in it for each part of each city. */
export function findOutsideCities({ features }: CityBoundaries): Ring[] {
  const holes = features
    .flatMap(({ geometry }) =>
      geometry.type === "Polygon"
        ? geometry.coordinates
        : geometry.coordinates.flat(),
    )
    .map((ring) => ring.map(([lng, lat]): Ring[number] => [lat!, lng!]));
  return [WORLD, ...holes];
}

export function fadeOutsideCities(
  map: LeafletMap,
  boundaries: CityBoundaries,
): void {
  // In a pane of its own, because the parking lots move to the back of theirs whenever more of them load.
  const pane = "outsideCities";
  map.createPane(pane);
  new Polygon(findOutsideCities(boundaries), {
    ...STYLES.outsideCities,
    interactive: false,
    // Leaflet draws more of the map only once it stops moving. Without this much to spare, a drag would reveal streets
    // that aren't faded yet.
    renderer: new SVG({ pane, padding: 1 }),
  }).addTo(map);

  map.on("zoomend", () => {
    map
      .getContainer()
      .classList.toggle("is-city-zoom", map.getZoom() >= MIN_ZOOM_TO_FADE);
  });
}
