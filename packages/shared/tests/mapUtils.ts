import { expect, type FrameLocator, type Page } from "@playwright/test";

export async function openMap(page: Page, hash = ""): Promise<void> {
  await page.goto(hash);
  // The app shows the score card last, so by now every button works.
  await expect(page.locator(".scorecard-container")).toBeVisible();
}

/** Check that the score card shows the city, and that the city picker marks it in its list. */
export async function expectCity(
  page: Page | FrameLocator,
  name: string,
): Promise<void> {
  await expect(page.locator(".scorecard-title")).toHaveText(
    `Parking lots in ${name}`,
  );
  await expect(page.locator(".choices__item--choice.is-selected")).toHaveText(
    name,
  );
}

/**
 * Check that the city is on the part of the map that shows.
 *
 * Not with `toBeInViewport()`, which always passes: Leaflet keeps a boundary that is out of view as an empty path in the
 * corner of the map.
 */
export async function expectOnScreen(
  page: Page,
  cityId: string,
): Promise<void> {
  await expect(page.locator(`#${cityId}`)).toBeVisible();
}

/** Choose a city from the city picker, resolving once the page shows it. */
export async function chooseCity(
  page: Page | FrameLocator,
  name: string,
): Promise<void> {
  await page.locator(".change-city-button").click();
  await page.locator(`.choices__item--choice >> text="${name}"`).click();
  await expectCity(page, name);
}

/**
 * Zoom the map to `zoom`, resolving once the map has actually settled.
 *
 * Drives Leaflet directly and awaits its `moveend` event.
 */
export async function setZoom(page: Page, zoom: number): Promise<void> {
  await page.evaluate(
    (zoom) =>
      new Promise<void>((resolve) => {
        const { map } = window.mapTestHandles!;
        const target = Math.max(zoom, map.getMinZoom());
        if (target === map.getZoom()) {
          resolve();
          return;
        }
        map.once("moveend", () => resolve());
        map.setZoom(target);
      }),
    zoom,
  );
}

/** Zoom the map in by `levels`, resolving once the map has actually settled. */
export async function zoomIn(page: Page, levels: number): Promise<void> {
  const zoom = await page.evaluate(() => window.mapTestHandles!.map.getZoom());
  await setZoom(page, zoom + levels);
}

/** Zoom the map out by `levels`, resolving once the map has actually settled. */
export async function zoomOut(page: Page, levels: number): Promise<void> {
  const zoom = await page.evaluate(() => window.mapTestHandles!.map.getZoom());
  await setZoom(page, zoom - levels);
}
