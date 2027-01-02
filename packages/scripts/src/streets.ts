/**
 * The streets and water around each city, for its link preview. Only the main map has them. *Rejected: Connecticut too,
 * because its map has fewer visitors, and its 190 districts would be most of what we ask of a server that others share.*
 */
import fs from "node:fs/promises";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { CityId } from "@prn-parking-lots/shared/src/js/model/types.ts";
import type {
  BBox,
  FeatureCollection,
  MultiLineString,
  MultiPolygon,
  Position,
} from "geojson";
import { isEqual } from "lodash-es";

import { readBoundaries } from "./cityBoundaries.ts";
import {
  type Area,
  clipLine,
  clipRing,
  contains,
  findSea,
  isRing,
  joinLines,
  type Line,
  type Point,
  type Ring,
  simplify,
} from "./clip.ts";
import { writeJson } from "./json.ts";
import type { Shape } from "./newShape.ts";
import {
  fetchStreetsAndWater,
  type OsmElement,
  type OsmRelation,
  type OsmWay,
} from "./overpass.ts";

type StreetWidth = "wide" | "medium" | "narrow";

export type Streets = FeatureCollection<
  MultiPolygon | MultiLineString,
  { kind: "water" | StreetWidth }
> & {
  /** The frame they cover, which also tells whether they still fit the city's boundary. */
  bbox: BBox;
};

const WIDTHS: Record<string, StreetWidth> = {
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

/** About a meter, in degrees. */
const PRECISION = 5;
const TOLERANCE = 10 ** -PRECISION;

const round = (value: number) => Number(value.toFixed(PRECISION));

/** The link preview shows a city in a frame of this shape. */
const FRAME_WIDTH_TO_HEIGHT = 4 / 3;
/** The rest of the frame shows what is around the city. */
const MAX_SHARE_OF_FRAME = 0.8;

export function findFrame({ type, coordinates }: Shape): Area {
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
    west: round(lng - width / 2),
    south: round(lat - height / 2),
    east: round(lng + width / 2),
    north: round(lat + height / 2),
  };
}

const toBbox = ({ west, south, east, north }: Area): BBox => [
  west,
  south,
  east,
  north,
];

const toLine = (geometry: { lat: number; lon: number }[]): Line =>
  geometry.map(({ lat, lon }): Point => [lon, lat]);

const roundPoints = (line: Line): [number, number][] =>
  line.map(([lng, lat]) => [round(lng), round(lat)]);

function createLines(ways: OsmWay[], area: Area, width: StreetWidth) {
  return ways
    .filter(
      ({ tags }) =>
        WIDTHS[tags.highway ?? ""] === width &&
        tags.tunnel !== "yes" &&
        // A square, rather than a street.
        tags.area !== "yes",
    )
    .flatMap(({ geometry }) => clipLine(toLine(geometry), area))
    .map((line) => roundPoints(simplify(line, TOLERANCE)));
}

/** Puts each hole in the shape around it, as GeoJSON asks. */
function createPolygons(
  { outlines, holes }: { outlines: Ring[]; holes: Ring[] },
  area: Area,
): [number, number][][][] {
  const finish = (ring: Ring) =>
    roundPoints(simplify(clipRing(ring, area), TOLERANCE));
  return outlines
    .map((outline) =>
      [outline, ...holes.filter((hole) => contains(outline, hole[0]!))]
        .map(finish)
        // Fewer points than a triangle: outside the area, or too small to see.
        .filter((ring, i) => i === 0 || ring.length > 3),
    )
    .filter(([outline]) => outline!.length > 3);
}

function findRings({ members }: OsmRelation, role: "outer" | "inner"): Ring[] {
  const lines = members
    .filter((member) => member.role === role && member.geometry)
    .map(({ geometry }) => toLine(geometry!));
  return joinLines(lines, { canReverse: true }).filter(isRing);
}

function createWater(elements: readonly OsmElement[], area: Area) {
  const ways = elements.filter((element) => element.type === "way");
  const lines = (kind: string) =>
    ways
      .filter(({ tags }) => tags.natural === kind)
      .map(({ geometry }) => toLine(geometry));

  const { seas, islands } = findSea(lines("coastline"), area);
  return [
    { outlines: seas, holes: islands },
    { outlines: lines("water").filter(isRing), holes: [] },
    ...elements
      .filter((element) => element.type === "relation")
      .map((relation) => ({
        outlines: findRings(relation, "outer"),
        holes: findRings(relation, "inner"),
      })),
  ].flatMap((shape) => createPolygons(shape, area));
}

export function createStreets(
  elements: readonly OsmElement[],
  area: Area,
): Streets {
  const ways = elements.filter((element) => element.type === "way");
  const widths: StreetWidth[] = ["narrow", "medium", "wide"];
  return {
    type: "FeatureCollection",
    bbox: toBbox(area),
    features: [
      {
        type: "Feature",
        properties: { kind: "water" },
        geometry: {
          type: "MultiPolygon",
          coordinates: createWater(elements, area),
        },
      },
      ...widths.map((width) => ({
        type: "Feature" as const,
        properties: { kind: width },
        geometry: {
          type: "MultiLineString" as const,
          coordinates: createLines(ways, area, width),
        },
      })),
    ],
  };
}

const buildFilePath = (cityId: string) =>
  `packages/primary/data/streets/${cityId}.geojson`;

/** Whether the streets were saved for this boundary, rather than for an older one. */
export function isUpToDate({ bbox }: Streets, boundary: Shape): boolean {
  return isEqual(bbox, toBbox(findFrame(boundary)));
}

async function readStreets(cityId: string): Promise<Streets | null> {
  try {
    return JSON.parse(await fs.readFile(buildFilePath(cityId), "utf8"));
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

/** Returns the cities with no streets, or whose boundary has changed since. */
export async function findOutdatedStreets(): Promise<
  { cityId: CityId; boundary: Shape }[]
> {
  const { features } = await readBoundaries("primary");
  const cities = await Promise.all(
    features.map(async ({ properties: { id }, geometry }) => ({
      cityId: parseCityId(id),
      boundary: geometry,
      streets: await readStreets(id),
    })),
  );
  return cities.filter(
    ({ streets, boundary }) => !streets || !isUpToDate(streets, boundary),
  );
}

export async function updateStreets(
  cityId: CityId,
  boundary: Shape,
): Promise<void> {
  const frame = findFrame(boundary);
  const elements = await fetchStreetsAndWater(frame);
  await writeJson(buildFilePath(cityId), createStreets(elements, frame));
}
