import { expect, test } from "@playwright/test";

import {
  getAllDropdownValues,
  loadMap,
  readCityStats,
} from "@prn-parking-lots/shared/tests/integrationUtils.ts";

test("every city is in the dropdown", async ({ page }) => {
  const cityStats = await readCityStats();
  const expectedCities = Object.values(cityStats).map(({ name }) => name);
  await loadMap(page);
  const dropdownValues = await getAllDropdownValues(page);
  expect(dropdownValues).toEqual(expectedCities);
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
