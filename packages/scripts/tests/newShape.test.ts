import { expect, test } from "@playwright/test";

import { readNewShape } from "../src/newShape";

test.describe("readNewShape()", () => {
  test("returns only the geometry", async () => {
    expect(await readNewShape("tests/data/valid-update.geojson")).toEqual({
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [-149.882346, 61.21507, 0],
            [-149.881658, 61.215067, 0],
          ],
        ],
        [
          [
            [-149.877452, 61.220168, 0],
            [-149.877165, 61.220169, 0],
          ],
        ],
      ],
    });
  });

  for (const fileName of [
    "empty-update",
    "too-many-updates",
    "not-a-collection",
  ]) {
    test(`errors unless there is exactly one feature: ${fileName}`, async () => {
      await expect(
        readNewShape(`tests/data/${fileName}.geojson`),
      ).rejects.toThrow(/expects exactly one entry in `features`/);
    });
  }
});
