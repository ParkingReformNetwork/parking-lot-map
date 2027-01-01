import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";

import { readJson } from "./json.ts";

export type Shape = Polygon | MultiPolygon;

export async function readNewShape(filePath: string): Promise<Shape> {
  const { features } = await readJson<FeatureCollection<Shape>>(
    filePath,
    "update",
  );
  if (!Array.isArray(features) || features.length !== 1) {
    throw new Error(
      `The script expects exactly one entry in \`features\` of ${filePath} because you can only update one city at a time.`,
    );
  }
  return features[0].geometry;
}
