/**
 * The part of the map where a whole city shows, clear of the score card and the footer. It may be below the score card, or
 * between it and the map's buttons, whichever shows the city larger.
 */
import { type LeafletMap, Point, type Polygon } from "leaflet";

/** How far an area is from each edge of the map, in pixels. */
export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface Size {
  width: number;
  height: number;
}

/** Keeps a city's boundary from touching what is around it. */
const MARGIN = 8;

/** With less room than this, a city would be too small to be worth keeping clear. */
const MIN_ROOM = 100;

/** Returns the areas that have room for a city, or the whole map when none does. */
export function findFreeAreas(
  map: Size,
  /** Measured from the top left corner of the map. */
  card: { left: number; bottom: number },
  /** The right edge of the map's buttons, from the left of the map. */
  buttonsRight: number,
  footerHeight: number,
): Padding[] {
  const edges = {
    top: MARGIN,
    right: MARGIN,
    bottom: footerHeight + MARGIN,
    left: MARGIN,
  };
  const besideCard = {
    ...edges,
    right: map.width - card.left + MARGIN,
    left: buttonsRight + MARGIN,
  };
  const belowCard = { ...edges, top: card.bottom + MARGIN };

  const withRoom = [besideCard, belowCard].filter(
    ({ top, right, bottom, left }) =>
      map.width - left - right >= MIN_ROOM &&
      map.height - top - bottom >= MIN_ROOM,
  );
  return withRoom.length > 0 ? withRoom : [edges];
}

function measureFreeAreas(map: LeafletMap): Padding[] {
  const container = map.getContainer();
  const mapRect = container.getBoundingClientRect();
  const card = document.querySelector(".scorecard-container");
  // The details stay open from one city to the next, and would leave almost no room on a phone. So measure the card as
  // if they were closed.
  const cardEnd = card?.querySelector("summary");
  const buttons = container.querySelector(".leaflet-control-zoom");
  const footer = container.querySelector(".leaflet-control-attribution");
  // Leaflet's timers can still move the map after the page's content was replaced.
  if (!card || !cardEnd || !buttons || !footer) {
    return [{ top: 0, right: 0, bottom: 0, left: 0 }];
  }
  return findFreeAreas(
    mapRect,
    {
      left: card.getBoundingClientRect().left - mapRect.left,
      bottom: cardEnd.getBoundingClientRect().bottom - mapRect.top,
    },
    buttons.getBoundingClientRect().right - mapRect.left,
    footer.getBoundingClientRect().height,
  );
}

/** Where the whole city shows as large as possible, and the zoom that it needs there. */
export function findCityView(
  map: LeafletMap,
  boundary: Polygon,
): { padding: Padding; zoom: number } {
  return measureFreeAreas(map)
    .map((padding) => ({
      padding,
      zoom: map.getBoundsZoom(
        boundary.getBounds(),
        false,
        new Point(padding.left + padding.right, padding.top + padding.bottom),
      ),
    }))
    .reduce((best, view) => (view.zoom > best.zoom ? view : best));
}

/** The middle of the area where the city would show, which is where a visitor sees the center of the map. */
export function findFocus(map: LeafletMap, boundary: Polygon): Point {
  const { top, right, bottom, left } = findCityView(map, boundary).padding;
  const { x: width, y: height } = map.getSize();
  return new Point((left + width - right) / 2, (top + height - bottom) / 2);
}
