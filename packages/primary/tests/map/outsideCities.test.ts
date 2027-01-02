import { expect, test } from "@playwright/test";

import { openMap, setZoom } from "@prn-parking-lots/shared/tests/mapUtils.ts";

test("the streets outside the city fade until the visitor zooms far out", async ({
  page,
}) => {
  await openMap(page);
  const fade = page.locator(".leaflet-outsideCities-pane path");
  await expect(fade).toBeVisible();

  await setZoom(page, 12);
  await expect(fade).toBeVisible();

  await setZoom(page, 11.75);
  await expect(fade).toBeHidden();
});
