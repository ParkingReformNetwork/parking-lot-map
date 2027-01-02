import { expect, test } from "@playwright/test";

import type { Shape } from "../../src/newShape";
import { createStreets } from "../../src/streets/createStreets";
import { findFrame } from "../../src/streets/frame";
import { isUpToDate } from "../../src/streets/streetFiles";

test("isUpToDate() is false once the boundary reaches further", () => {
  const boundary = (east: number): Shape => ({
    type: "Polygon",
    coordinates: [
      [
        [0, 0],
        [0, 1],
        [east, 1],
        [0, 0],
      ],
    ],
  });
  const streets = createStreets([], findFrame(boundary(2)));
  expect(isUpToDate(streets, boundary(2))).toBe(true);
  expect(isUpToDate(streets, boundary(3))).toBe(false);
});
