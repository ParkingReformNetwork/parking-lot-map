import { test } from "@playwright/test";
import {
  expectCity,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

// Only Connecticut's districts are close enough to each other for this.
test("a district stays chosen when another is closer to the middle of the map", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 675 });
  await openMap(page, "#city=fairfield-black-rock");
  await expectCity(page, "Fairfield - Black Rock");
});
