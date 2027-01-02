import { expect, test } from "@playwright/test";

import { findOutsideCities } from "../src/js/map/outsideCities";

test("findOutsideCities() makes a hole for each part of each city", () => {
  const outside = findOutsideCities({
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { id: "one-part" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [-84, 33],
              [-83, 33],
              [-83, 34],
              [-84, 33],
            ],
          ],
        },
      },
      {
        type: "Feature",
        properties: { id: "two-parts" },
        geometry: {
          type: "MultiPolygon",
          coordinates: [
            [
              [
                [-73, 41],
                [-72, 41],
                [-72, 42],
                [-73, 41],
              ],
            ],
            [
              [
                [-71, 41],
                [-70, 41],
                [-70, 42],
                [-71, 41],
              ],
            ],
          ],
        },
      },
    ],
  });

  expect(outside).toEqual([
    [
      [-85, -180],
      [-85, 180],
      [85, 180],
      [85, -180],
    ],
    [
      [33, -84],
      [33, -83],
      [34, -83],
      [33, -84],
    ],
    [
      [41, -73],
      [41, -72],
      [42, -72],
      [41, -73],
    ],
    [
      [41, -71],
      [41, -70],
      [42, -70],
      [41, -71],
    ],
  ]);
});
