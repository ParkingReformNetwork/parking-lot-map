import { expect, test } from "@playwright/test";

import {
  getAllCityPickerValues,
  loadMap,
  readCityStats,
} from "@prn-parking-lots/shared/tests/integrationUtils.ts";

test("every city is in the city picker", async ({ page }) => {
  const cityStats = await readCityStats();
  const expectedCities = Object.values(cityStats).map(({ name }) => name);
  await loadMap(page);
  const cityPickerValues = await getAllCityPickerValues(page);
  expect(cityPickerValues).toEqual(expectedCities);
});

test("the list of cities is hidden until the picker is opened", async ({
  page,
}) => {
  // Without its styles, the picker shows the whole list across the page.
  await loadMap(page);
  const list = page.locator(".choices__list--dropdown");
  await expect(list).toBeHidden();
  await page.click(".choices");
  await expect(list).toBeVisible();
});
