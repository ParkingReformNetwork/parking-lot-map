import type { CityId } from "@prn-parking-lots/shared/src/js/model/types.ts";
import type { Feature } from "geojson";

import type { Pkg } from "./args.ts";
import { writeJson } from "./json.ts";
import type { Shape } from "./newShape.ts";

export function createParkingLots(
  cityId: CityId,
  shape: Shape,
): Feature<Shape, { id: string }> {
  return {
    type: "Feature",
    properties: { id: cityId },
    geometry: shape,
  };
}

export async function writeParkingLots(
  pkg: Pkg,
  cityId: CityId,
  shape: Shape,
): Promise<void> {
  await writeJson(
    `packages/${pkg}/data/parking-lots/${cityId}.geojson`,
    createParkingLots(cityId, shape),
  );
}
