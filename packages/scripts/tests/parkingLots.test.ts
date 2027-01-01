import { expect, test } from "@playwright/test";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { Polygon } from "geojson";

import { createParkingLots } from "../src/parkingLots";

test("createParkingLots() holds only the ID and the shape", () => {
  const shape: Polygon = { type: "Polygon", coordinates: [[[1, 1]]] };
  expect(createParkingLots(parseCityId("shoup-ville-az"), shape)).toEqual({
    type: "Feature",
    properties: { id: "shoup-ville-az" },
    geometry: shape,
  });
});
