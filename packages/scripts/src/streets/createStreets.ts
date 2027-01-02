import type {
  BBox,
  FeatureCollection,
  MultiLineString,
  MultiPolygon,
} from "geojson";

import { clipLine, clipRing } from "./clip.ts";
import { type Frame, toBbox } from "./frame.ts";
import {
  contains,
  isRing,
  joinLines,
  type Line,
  type Point,
  type Ring,
  simplify,
} from "./lines.ts";
import type { OsmElement, OsmRelation, OsmWay } from "./overpass.ts";
import { roundDegrees, TOLERANCE } from "./precision.ts";
import { findSea } from "./sea.ts";

type StreetWidth = "wide" | "medium" | "narrow";

export type Streets = FeatureCollection<
  MultiPolygon | MultiLineString,
  { kind: "water" | StreetWidth }
> & {
  /** The frame they cover, which also tells whether they still fit the city's boundary. */
  bbox: BBox;
};

/** The value of OpenStreetMap's `highway` tag for each street we show. */
const WIDTH_BY_HIGHWAY: Record<string, StreetWidth> = {
  motorway: "wide",
  trunk: "wide",
  primary: "wide",
  motorway_link: "medium",
  trunk_link: "medium",
  primary_link: "medium",
  secondary: "medium",
  tertiary: "medium",
  secondary_link: "narrow",
  tertiary_link: "narrow",
  unclassified: "narrow",
  residential: "narrow",
  living_street: "narrow",
  pedestrian: "narrow",
};

export const HIGHWAYS = Object.keys(WIDTH_BY_HIGHWAY);

const toLine = (geometry: { lat: number; lon: number }[]): Line =>
  geometry.map(({ lat, lon }): Point => [lon, lat]);

const roundPoints = (line: Line): [number, number][] =>
  line.map(([lng, lat]) => [roundDegrees(lng), roundDegrees(lat)]);

function createLines(ways: OsmWay[], frame: Frame, width: StreetWidth) {
  return ways
    .filter(
      ({ tags }) =>
        WIDTH_BY_HIGHWAY[tags.highway ?? ""] === width &&
        tags.tunnel !== "yes" &&
        // A square, rather than a street.
        tags.area !== "yes",
    )
    .flatMap(({ geometry }) => clipLine(toLine(geometry), frame))
    .map((line) => roundPoints(simplify(line, TOLERANCE)));
}

/** Puts each hole in the shape around it, as GeoJSON asks. */
function createPolygons(
  { outlines, holes }: { outlines: Ring[]; holes: Ring[] },
  frame: Frame,
): [number, number][][][] {
  const finish = (ring: Ring) =>
    roundPoints(simplify(clipRing(ring, frame), TOLERANCE));
  return outlines
    .map((outline) =>
      [outline, ...holes.filter((hole) => contains(outline, hole[0]!))]
        .map(finish)
        // Fewer points than a triangle: outside the frame, or too small to see.
        .filter((ring, i) => i === 0 || ring.length > 3),
    )
    .filter(([outline]) => outline!.length > 3);
}

function joinMembers(
  { members }: OsmRelation,
  role: "outer" | "inner",
): Ring[] {
  const lines = members
    .filter((member) => member.role === role && member.geometry)
    .map(({ geometry }) => toLine(geometry!));
  return joinLines(lines, { canReverse: true }).filter(isRing);
}

function createWater(elements: readonly OsmElement[], frame: Frame) {
  const ways = elements.filter((element) => element.type === "way");
  const lines = (kind: string) =>
    ways
      .filter(({ tags }) => tags.natural === kind)
      .map(({ geometry }) => toLine(geometry));

  const { seas, islands } = findSea(lines("coastline"), frame);
  return [
    { outlines: seas, holes: islands },
    { outlines: lines("water").filter(isRing), holes: [] },
    ...elements
      .filter((element) => element.type === "relation")
      .map((relation) => ({
        outlines: joinMembers(relation, "outer"),
        holes: joinMembers(relation, "inner"),
      })),
  ].flatMap((shape) => createPolygons(shape, frame));
}

export function createStreets(
  elements: readonly OsmElement[],
  frame: Frame,
): Streets {
  const ways = elements.filter((element) => element.type === "way");
  const widths: StreetWidth[] = ["narrow", "medium", "wide"];
  return {
    type: "FeatureCollection",
    bbox: toBbox(frame),
    features: [
      {
        type: "Feature",
        properties: { kind: "water" },
        geometry: {
          type: "MultiPolygon",
          coordinates: createWater(elements, frame),
        },
      },
      ...widths.map((width) => ({
        type: "Feature" as const,
        properties: { kind: width },
        geometry: {
          type: "MultiLineString" as const,
          coordinates: createLines(ways, frame, width),
        },
      })),
    ],
  };
}
