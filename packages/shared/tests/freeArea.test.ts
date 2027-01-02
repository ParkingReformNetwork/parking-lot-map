import { expect, test } from "@playwright/test";

import { findFreeAreas } from "../src/js/map/freeArea";

test.describe("findFreeAreas()", () => {
  const buttons = { right: 54, bottom: 241 };

  test("returns the areas around the score card and the buttons, each above and beside the logo", () => {
    const areas = findFreeAreas(
      { width: 1200, height: 600 },
      {
        card: { left: 900, bottom: 180 },
        buttons,
        logo: { right: 108, top: 570 },
      },
      20,
    );

    expect(areas).toEqual([
      // Between the buttons and the score card.
      { top: 8, right: 308, bottom: 38, left: 62 },
      { top: 8, right: 308, bottom: 28, left: 116 },
      // Below the score card, right of the buttons.
      { top: 188, right: 8, bottom: 38, left: 62 },
      { top: 188, right: 8, bottom: 28, left: 116 },
      // Below both.
      { top: 249, right: 8, bottom: 38, left: 8 },
      { top: 249, right: 8, bottom: 28, left: 116 },
    ]);
  });

  test("stays below the score card when it is taller than the buttons", () => {
    const areas = findFreeAreas(
      { width: 375, height: 457 },
      {
        card: { left: 107, bottom: 260 },
        buttons,
        logo: { right: 88, top: 403 },
      },
      36,
    );

    // There is no room between the buttons and the score card.
    expect(areas).toEqual([
      { top: 268, right: 8, bottom: 62, left: 62 },
      { top: 268, right: 8, bottom: 44, left: 96 },
      { top: 268, right: 8, bottom: 62, left: 8 },
      { top: 268, right: 8, bottom: 44, left: 96 },
    ]);
  });

  test("leaves out the areas below the score card on a short map", () => {
    const areas = findFreeAreas(
      { width: 667, height: 300 },
      {
        card: { left: 379, bottom: 172 },
        buttons,
        logo: { right: 108, top: 255 },
      },
      20,
    );

    expect(areas).toEqual([
      { top: 8, right: 296, bottom: 53, left: 62 },
      { top: 8, right: 296, bottom: 28, left: 116 },
    ]);
  });

  test("returns the whole map when no area has room", () => {
    const areas = findFreeAreas(
      { width: 335, height: 250 },
      {
        card: { left: 67, bottom: 172 },
        buttons,
        logo: { right: 88, top: 196 },
      },
      36,
    );

    expect(areas).toEqual([{ top: 8, right: 8, bottom: 44, left: 8 }]);
  });
});
