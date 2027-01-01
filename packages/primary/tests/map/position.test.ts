import { expect, type Page, test } from "@playwright/test";

import {
  expectCity,
  expectOnScreen,
  openMap,
  setZoom,
  zoomOut,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

/** Drag the map sideways by exactly `distance` pixels. */
async function dragMap(page: Page, distance: number): Promise<void> {
  // With inertia, the map keeps sliding by an amount that depends on how fast the mouse events arrive.
  await page.evaluate(() => {
    window.mapTestHandles!.map.options.inertia = false;
  });
  await page.mouse.move(600, 500);
  await page.mouse.down();
  await page.mouse.move(600 + distance, 500, { steps: 5 });
  await page.mouse.up();
}

test("moving the map chooses the city closest to its center", async ({
  page,
}) => {
  await openMap(page);
  await setZoom(page, 8);

  // Drag map until Birmingham is closer to the center than Atlanta.
  await dragMap(page, 300);

  await expectCity(page, "Birmingham, AL");
  // The map stays where the visitor left it, rather than move to Birmingham.
  await expectOnScreen(page, "atlanta-ga");
});

test.describe("clicking a city's boundary", () => {
  test("chooses the city", async ({ page }) => {
    await openMap(page);
    // The furthest out that a click counts. Atlanta stays closest to the center, so only the click can change the city.
    await setZoom(page, 8);
    await expectCity(page, "Atlanta, GA");

    await page.locator("#birmingham-al").click({ force: true });

    await expectCity(page, "Birmingham, AL");
  });

  test("shows the city as on the first load", async ({ page }) => {
    const readView = () =>
      page.evaluate(() => {
        const { map } = window.mapTestHandles!;
        const { lat, lng } = map.getCenter();
        return `${lat.toFixed(3)}, ${lng.toFixed(3)}, zoom ${map.getZoom()}`;
      });
    await openMap(page);
    const firstView = await readView();

    // Close enough that Leaflet animates the way back.
    await zoomOut(page, 3);
    expect(await readView()).not.toEqual(firstView);
    await page.locator("#atlanta-ga").click({ force: true });

    await expect.poll(readView).toEqual(firstView);
  });

  test("does nothing when zoomed far out", async ({ page }) => {
    await openMap(page);
    await setZoom(page, 7);

    await page.locator("#birmingham-al").click({ force: true });

    // The click handler runs synchronously, so if it were going to change the city it already has.
    await expectCity(page, "Atlanta, GA");
  });
});
