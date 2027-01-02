/**
 * The part of the map where a whole city shows, clear of the score card, the buttons, the logo and the footer. Of the
 * places that are free, it is the one that shows the city largest.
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

/** What covers each corner of the map, measured from the map's top left corner. */
interface Corners {
  /** In the top right. */
  card: { left: number; bottom: number };
  /** In the top left. */
  buttons: { right: number; bottom: number };
  /** In the bottom left. */
  logo: { right: number; top: number };
}

/** Returns the areas that have room for a city, or the whole map when none does. */
export function findFreeAreas(
  map: Size,
  { card, buttons, logo }: Corners,
  footerHeight: number,
): Padding[] {
  const edges = {
    top: MARGIN,
    right: MARGIN,
    bottom: footerHeight + MARGIN,
    left: MARGIN,
  };
  const besideButtons = { ...edges, left: buttons.right + MARGIN };
  const betweenBoth = {
    ...besideButtons,
    right: map.width - card.left + MARGIN,
  };
  const belowCard = { ...besideButtons, top: card.bottom + MARGIN };
  const belowBoth = {
    ...edges,
    top: Math.max(card.bottom, buttons.bottom) + MARGIN,
  };

  const aboveLogo = map.height - logo.top + MARGIN;
  const besideLogo = logo.right + MARGIN;
  const withRoom = [betweenBoth, belowCard, belowBoth]
    .flatMap((area) => [
      { ...area, bottom: Math.max(area.bottom, aboveLogo) },
      { ...area, left: Math.max(area.left, besideLogo) },
    ])
    .filter(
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
  // Leaves out the details below the buttons. They stay open from one city to the next, and would leave almost no room on
  // a phone.
  const cardEnd = card?.querySelector(".scorecard-buttons");
  const buttons = document.querySelector(".page-buttons");
  const logo = document.querySelector(".prn-logo");
  const footer = container.querySelector(".leaflet-control-attribution");
  // Leaflet's timers can still move the map after the page's content was replaced.
  if (!card || !cardEnd || !buttons || !logo || !footer) {
    return [{ top: 0, right: 0, bottom: 0, left: 0 }];
  }
  const buttonsRect = buttons.getBoundingClientRect();
  const logoRect = logo.getBoundingClientRect();
  return findFreeAreas(
    mapRect,
    {
      card: {
        left: card.getBoundingClientRect().left - mapRect.left,
        bottom: cardEnd.getBoundingClientRect().bottom - mapRect.top,
      },
      buttons: {
        right: buttonsRect.right - mapRect.left,
        bottom: buttonsRect.bottom - mapRect.top,
      },
      logo: {
        right: logoRect.right - mapRect.left,
        top: logoRect.top - mapRect.top,
      },
    },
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
