import { expect, test } from "@playwright/test";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type {
  Feature,
  FeatureCollection,
  MultiPolygon,
  Polygon,
} from "geojson";

import { setBoundary } from "../src/cityBoundaries";

const OLD_SHAPE: Polygon = { type: "Polygon", coordinates: [[[1, 1]]] };
const NEW_SHAPE: MultiPolygon = {
  type: "MultiPolygon",
  coordinates: [[[[2, 2]]]],
};

function boundary(
  id: string,
  geometry: Polygon | MultiPolygon,
): Feature<Polygon | MultiPolygon, { id: string }> {
  return { type: "Feature", properties: { id }, geometry };
}

test.describe("setBoundary()", () => {
  const honolulu = boundary("honolulu-hi", OLD_SHAPE);
  const shoupVille = boundary("shoup-ville-az", OLD_SHAPE);
  const boundaries: FeatureCollection<Polygon | MultiPolygon, { id: string }> =
    { type: "FeatureCollection", features: [honolulu, shoupVille] };

  test("adds a new city in order", () => {
    const id = parseCityId("parking-reform-now");
    expect(setBoundary(boundaries, id, NEW_SHAPE)).toEqual({
      type: "FeatureCollection",
      features: [honolulu, boundary(id, NEW_SHAPE), shoupVille],
    });
  });

  test("replaces the whole shape of an existing city", () => {
    const id = parseCityId("honolulu-hi");
    expect(setBoundary(boundaries, id, NEW_SHAPE)).toEqual({
      type: "FeatureCollection",
      features: [boundary(id, NEW_SHAPE), shoupVille],
    });
  });
});
