/**
 * The streets and water around each city, for its link preview. Only the main map has them. *Rejected: Connecticut too,
 * because its map has fewer visitors, and its 190 districts would be most of what we ask of a server that others share.*
 */
import fs from "node:fs/promises";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { CityId } from "@prn-parking-lots/shared/src/js/model/types.ts";
import { isEqual } from "lodash-es";

import { readBoundaries } from "../cityBoundaries.ts";
import { writeJson } from "../json.ts";
import type { Shape } from "../newShape.ts";
import { createStreets, HIGHWAYS, type Streets } from "./createStreets.ts";
import { findFrame, toBbox } from "./frame.ts";
import { fetchStreetsAndWater } from "./overpass.ts";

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
export async function findOutdatedCities(): Promise<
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
  const elements = await fetchStreetsAndWater(frame, HIGHWAYS);
  await writeJson(buildFilePath(cityId), createStreets(elements, frame));
}
