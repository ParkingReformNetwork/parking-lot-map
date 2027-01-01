import { expect, test } from "@playwright/test";
import { LatLng } from "leaflet";

import { findCentralCity } from "../src/js/map/position";
import { parseCityId } from "../src/js/model/cityId";

test.describe("findCentralCity()", () => {
  const center = new LatLng(40, -74);
  const atCenter = { cityId: parseCityId("at-center"), center };
  const near = { cityId: parseCityId("near"), center: new LatLng(40, -75) };
  const far = { cityId: parseCityId("far"), center: new LatLng(40, -80) };

  test("returns the closest city", () => {
    expect(findCentralCity(center, [far, near])).toEqual("near");
    expect(findCentralCity(center, [near, far])).toEqual("near");
  });

  test("counts a distance of 0 as the closest", () => {
    expect(findCentralCity(center, [atCenter, near])).toEqual("at-center");
  });

  test("returns null when there are no cities", () => {
    expect(findCentralCity(center, [])).toBeNull();
  });
});
