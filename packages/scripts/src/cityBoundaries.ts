import type { CityId } from "@prn-parking-lots/shared/src/js/model/types.ts";
import type { Feature, FeatureCollection } from "geojson";

import type { Pkg } from "./args.ts";
import { compareIds } from "./cityId.ts";
import { readJson, writeJson } from "./json.ts";
import type { Shape } from "./newShape.ts";

type CityBoundaries = FeatureCollection<Shape, { id: string }>;

/** Returns the boundaries in order, with this city's added or replaced. */
export function setBoundary(
  boundaries: CityBoundaries,
  cityId: CityId,
  shape: Shape,
): CityBoundaries {
  const boundary: Feature<Shape, { id: string }> = {
    type: "Feature",
    properties: { id: cityId },
    geometry: shape,
  };
  const others = boundaries.features.filter(
    ({ properties }) => properties.id !== cityId,
  );
  return {
    ...boundaries,
    features: [...others, boundary].sort((a, b) =>
      compareIds(a.properties.id, b.properties.id),
    ),
  };
}

export async function writeBoundary(
  pkg: Pkg,
  cityId: CityId,
  shape: Shape,
): Promise<void> {
  const filePath = `packages/${pkg}/data/city-boundaries.geojson`;
  const boundaries = await readJson<CityBoundaries>(
    filePath,
    "city boundaries",
  );
  await writeJson(filePath, setBoundary(boundaries, cityId, shape));
}
