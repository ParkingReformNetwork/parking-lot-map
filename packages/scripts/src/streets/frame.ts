import type { BBox, Position } from "geojson";

import type { Shape } from "../newShape.ts";
import { roundDegrees } from "./precision.ts";

/** The part of the world that a city's link preview shows. */
export interface Frame {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** The link preview shows a city in a frame of this shape. */
const FRAME_WIDTH_TO_HEIGHT = 4 / 3;
/** The rest of the frame shows what is around the city. */
const MAX_SHARE_OF_FRAME = 0.8;

export function findFrame({ type, coordinates }: Shape): Frame {
  const points: Position[] = (
    type === "Polygon" ? coordinates : coordinates.flat()
  ).flat();
  const lngs = points.map(([lng]) => lng!);
  const lats = points.map(([, lat]) => lat!);
  const [west, east] = [Math.min(...lngs), Math.max(...lngs)];
  const [south, north] = [Math.min(...lats), Math.max(...lats)];
  const [lng, lat] = [(west + east) / 2, (south + north) / 2];

  // A degree of longitude is shorter than one of latitude, except at the equator.
  const lngPerLat = 1 / Math.cos((lat * Math.PI) / 180);
  const height =
    Math.max(north - south, (east - west) / lngPerLat / FRAME_WIDTH_TO_HEIGHT) /
    MAX_SHARE_OF_FRAME;
  const width = height * FRAME_WIDTH_TO_HEIGHT * lngPerLat;
  return {
    west: roundDegrees(lng - width / 2),
    south: roundDegrees(lat - height / 2),
    east: roundDegrees(lng + width / 2),
    north: roundDegrees(lat + height / 2),
  };
}

export const toBbox = ({ west, south, east, north }: Frame): BBox => [
  west,
  south,
  east,
  north,
];
