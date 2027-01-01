import { expect, test } from "@playwright/test";
import { keyByCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import { openMap } from "@prn-parking-lots/shared/tests/mapUtils.ts";
import { readCityStats } from "@prn-parking-lots/shared/tests/readCityStats.ts";

import createCityPickerContents from "../src/js/cityPicker";

test("createCityPickerContents", () => {
  const common = {
    percentage: 0,
    population: 0,
    transitStation: null,
    county: "Hartford County",
  };
  const input = {
    city1: {
      ...common,
      name: "City 1",
    },
    city2: {
      ...common,
      name: "City 2",
    },
  };
  const commonExpected = {
    nicknames: [],
    state: { code: "CT", name: "Connecticut" },
    county: "Hartford County",
  };
  expect(createCityPickerContents(keyByCityId(input))).toEqual({
    useGroups: false,
    cities: [
      { ...commonExpected, id: "city1", name: "City 1" },
      { ...commonExpected, id: "city2", name: "City 2" },
    ],
  });
});

test("every city is in the list", async ({ page }) => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  await openMap(page);
  await expect(page.locator(".choices__item--choice")).toHaveText(names);
});

test("the list of cities is hidden until the picker is opened", async ({
  page,
}) => {
  // Without its styles, the picker shows the whole list across the page.
  await openMap(page);
  const list = page.locator(".choices__list--dropdown");
  await expect(list).toBeHidden();
  await page.click(".choices");
  await expect(list).toBeVisible();
});
