import { expect, type FrameLocator, type Page } from "@playwright/test";

export async function openMap(page: Page, hash = ""): Promise<void> {
  await page.goto(hash);
  // The app shows the score card last, so by now every button works.
  await expect(page.locator(".scorecard-container")).toBeVisible();
}

/** Check that both the score card and the city picker show the city. */
export async function expectCity(
  page: Page | FrameLocator,
  name: string,
): Promise<void> {
  await expect(page.locator(".scorecard-title")).toHaveText(
    `Parking lots in ${name}`,
  );
  await expect(page.locator(".choices__list--single")).toHaveText(name);
}

/** Choose a city from the city picker, resolving once the page shows it. */
export async function chooseCity(
  page: Page | FrameLocator,
  name: string,
): Promise<void> {
  await page.locator(".choices").click();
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

/** Zoom the map out by `levels`, resolving once the map has actually settled. */
export async function zoomOut(page: Page, levels: number): Promise<void> {
  const zoom = await page.evaluate(() => window.mapTestHandles!.map.getZoom());
  await setZoom(page, zoom - levels);
}
