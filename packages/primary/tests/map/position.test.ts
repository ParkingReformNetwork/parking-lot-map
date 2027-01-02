import { expect, type Page, test } from "@playwright/test";

import {
  expectCity,
  expectOnScreen,
  openMap,
  setZoom,
  zoomIn,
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

function readView(page: Page): Promise<string> {
  return page.evaluate(() => {
    const { map } = window.mapTestHandles!;
    const { lat, lng } = map.getCenter();
    return `${lat.toFixed(3)}, ${lng.toFixed(3)}, zoom ${map.getZoom()}`;
  });
}

/** Where the city's boundary is on the page, and what is around it. */
function readEdges(page: Page, cityId: string) {
  return page.evaluate((cityId) => {
    const measure = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect();
    return {
      city: measure(`#${cityId}`),
      map: measure("#map"),
      card: measure(".scorecard-container"),
      footer: measure(".leaflet-control-attribution"),
    };
  }, cityId);
}

test.describe("the whole city shows", () => {
  test.describe("on a wide screen", () => {
    test.use({ viewport: { width: 1200, height: 675 } });

    test("beside the score card", async ({ page }) => {
      await openMap(page);

      const { city, map, card, footer } = await readEdges(page, "atlanta-ga");
      expect(city.left).toBeGreaterThan(map.left);
      expect(city.right).toBeLessThan(card.left);
      expect(city.top).toBeGreaterThan(map.top);
      expect(city.bottom).toBeLessThan(footer.top);
    });
  });

  test.describe("on a phone", () => {
    // Here, the footer wraps to a second line.
    test.use({ viewport: { width: 335, height: 600 } });

    test("below the score card", async ({ page }) => {
      await openMap(page, "#city=newark-nj");

      const { city, map, card, footer } = await readEdges(page, "newark-nj");
      expect(city.left).toBeGreaterThan(map.left);
      expect(city.right).toBeLessThan(map.right);
      expect(city.top).toBeGreaterThan(card.bottom);
      expect(city.bottom).toBeLessThan(footer.top);
    });

    test("just as large when the details are open", async ({ page }) => {
      await openMap(page, "#city=newark-nj");
      const firstView = await readView(page);

      await page.click(".scorecard-accordion-toggle");
      await zoomOut(page, 3);
      // Not with the mouse, since the open details cover the city.
      await page.locator("#newark-nj").dispatchEvent("click");

      await expect.poll(() => readView(page)).toEqual(firstView);
    });
  });
});

test("the zoom buttons keep the city on the screen", async ({ page }) => {
  await openMap(page);
  const cityCenter = await page.evaluate(() => {
    const { map } = window.mapTestHandles!;
    // Without the animation, each click has ended before the next.
    map.options.zoomAnimationThreshold = 0;
    const city = document.querySelector("#atlanta-ga")!.getBoundingClientRect();
    const { left, top } = map.getContainer().getBoundingClientRect();
    return map.containerPointToLatLng([
      city.left + city.width / 2 - left,
      city.top + city.height / 2 - top,
    ]);
  });

  const zoomInButton = page.getByRole("button", { name: "Zoom in" });
  await zoomInButton.click();
  await zoomInButton.click();
  await zoomInButton.click();

  const isOnScreen = await page.evaluate(
    (center) => window.mapTestHandles!.map.getBounds().contains(center),
    cityCenter,
  );
  expect(isOnScreen).toBe(true);
});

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
    await openMap(page);
    const firstView = await readView(page);

    // Close enough that Leaflet animates the way back.
    await zoomOut(page, 3);
    expect(await readView(page)).not.toEqual(firstView);
    await page.locator("#atlanta-ga").click({ force: true });

    await expect.poll(() => readView(page)).toEqual(firstView);
  });

  test("keeps the view when zoomed in on the city", async ({ page }) => {
    await openMap(page);
    // Without the animation, the map would return to the whole city during the click, so there is nothing to wait for.
    await page.evaluate(() => {
      window.mapTestHandles!.map.options.zoomAnimationThreshold = 0;
    });
    await zoomIn(page, 1);
    const closeView = await readView(page);

    await page.locator("#atlanta-ga").click({ force: true });

    expect(await readView(page)).toEqual(closeView);
  });

  test("does nothing when zoomed far out", async ({ page }) => {
    await openMap(page);
    await setZoom(page, 7);

    await page.locator("#birmingham-al").click({ force: true });

    // The click handler runs synchronously, so if it were going to change the city it already has.
    await expectCity(page, "Atlanta, GA");
  });
});
