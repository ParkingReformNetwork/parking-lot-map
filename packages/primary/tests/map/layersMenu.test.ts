import { expect, test } from "@playwright/test";

import { openMap } from "@prn-parking-lots/shared/tests/mapUtils.ts";

test.describe("the layers menu on a small touchscreen", () => {
  test.use({ viewport: { width: 335, height: 600 }, hasTouch: true });

  test("opens over the score card", async ({ page }) => {
    await openMap(page);
    const layersControl = page.locator(".leaflet-control-layers");
    await layersControl.tap();
    await layersControl.getByRole("radio", { name: "Google Maps" }).tap();

    // `locator.tap()` would scroll the map until nothing covers the text.
    const text = await layersControl.getByText("High contrast").boundingBox();
    await page.touchscreen.tap(
      text!.x + text!.width / 2,
      text!.y + text!.height / 2,
    );
    await expect(
      layersControl.getByRole("radio", { name: "High contrast" }),
    ).toBeChecked();
  });

  test("keeps the chosen layer when it is opened again", async ({ page }) => {
    await openMap(page);
    const layersControl = page.locator(".leaflet-control-layers");
    const googleMaps = layersControl.getByRole("radio", {
      name: "Google Maps",
    });
    await layersControl.tap();
    await googleMaps.tap();
    await expect(googleMaps).toBeChecked();
    await page.locator("#map").tap({ position: { x: 300, y: 450 } });
    await expect(googleMaps).toBeHidden();

    await layersControl.tap();
    await expect(googleMaps).toBeChecked();
  });
});
