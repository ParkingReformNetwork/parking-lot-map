import { expect, test } from "@playwright/test";

import { findFreeAreas } from "../src/js/map/freeArea";

test.describe("findFreeAreas()", () => {
  test("returns the areas beside and below the score card", () => {
    const areas = findFreeAreas(
      { width: 1200, height: 600 },
      { left: 900, bottom: 180 },
      54,
      20,
    );

    expect(areas).toEqual([
      { top: 8, right: 308, bottom: 28, left: 62 },
      { top: 188, right: 8, bottom: 28, left: 8 },
    ]);
  });

  test("leaves out the area beside the score card on a narrow map", () => {
    const areas = findFreeAreas(
      { width: 375, height: 457 },
      { left: 107, bottom: 172 },
      54,
      36,
    );

    expect(areas).toEqual([{ top: 180, right: 8, bottom: 44, left: 8 }]);
  });

  test("leaves out the area below the score card on a short map", () => {
    const areas = findFreeAreas(
      { width: 667, height: 300 },
      { left: 379, bottom: 172 },
      54,
      20,
    );

    expect(areas).toEqual([{ top: 8, right: 296, bottom: 28, left: 62 }]);
  });

  test("returns the whole map when neither area has room", () => {
    const areas = findFreeAreas(
      { width: 335, height: 250 },
      { left: 67, bottom: 172 },
      54,
      36,
    );

    expect(areas).toEqual([{ top: 8, right: 8, bottom: 44, left: 8 }]);
  });
});
