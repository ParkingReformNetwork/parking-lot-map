import { expect, test } from "@playwright/test";

import { findFrame } from "../../src/streets/frame";

test.describe("findFrame()", () => {
  const findFrameOfSize = (height: number, width: number, lat: number) =>
    findFrame({
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [0, lat],
            [0, lat + height],
            [width, lat + height],
            [0, lat],
          ],
        ],
      ],
    });

  test("centers a tall city, with room around it", () => {
    expect(findFrameOfSize(0.8, 0.1, -0.4)).toEqual({
      west: -0.61667,
      south: -0.5,
      east: 0.71667,
      north: 0.5,
    });
  });

  test("fits a wide city, far from the equator", () => {
    const { west, south, east, north } = findFrameOfSize(0.01, 0.8, 59.995);
    expect(east - west).toBeCloseTo(1, 4);
    // At 60° north, a degree of longitude is half as long as one of latitude.
    expect(north - south).toBeCloseTo((1 / 2) * (3 / 4), 4);
  });
});
