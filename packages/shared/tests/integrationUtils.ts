import fs from "node:fs/promises";
import type { Page } from "@playwright/test";
import { parseCityId } from "../src/js/model/cityId";
import type {
  BaseCityStats,
  CityId,
  CityStatsCollection,
} from "../src/js/model/types";

export async function loadMap(page: Page, anchor?: string): Promise<void> {
  await page.goto(anchor ?? "");
  await page.waitForSelector(".choices");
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

export async function readCityStats<T extends BaseCityStats>(): Promise<
  CityStatsCollection<T>
> {
  const raw = await fs.readFile("data/city-stats.json");
  return JSON.parse(raw.toString()) as CityStatsCollection<T>;
}

export async function getAllCityPickerValues(page: Page): Promise<string[]> {
  const result = await page.$$eval(".choices__item--choice", (elements) =>
    Array.from(elements.map((opt) => opt.textContent?.trim() ?? "")),
  );
  result.sort();
  return result;
}

export async function getCurrentCity(
  page: Page,
): Promise<{ scorecardTitle: string; cityId: CityId }> {
  const [scorecardTitle, cityId] = await page.evaluate(() => {
    const title = document.querySelector(".scorecard-title")!.textContent!;
    const cityPickerValue = (
      document.querySelector("#city-picker") as HTMLSelectElement
    ).value;
    return [title, cityPickerValue];
  });
  return { scorecardTitle, cityId: parseCityId(cityId) };
}
