import { expect, test } from "@playwright/test";
import { keyByCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import {
  expectCity,
  expectOnScreen,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";
import { readCityStats } from "@prn-parking-lots/shared/tests/readCityStats.ts";

import createCityPickerContents from "../src/js/cityPicker";

test("createCityPickerContents", () => {
  const common = {
    percentage: 0,
    cityType: "",
    population: 0,
    urbanizedAreaPopulation: 0,
    parkingScore: null,
    reforms: null,
  };
  const input = {
    "city1-ny": {
      ...common,
      name: "City 1, NY",
      maintainerEmail: null,
    },
    "new-york-ny": {
      ...common,
      name: "New York, NY",
      maintainerEmail: "some-email@web.com",
    },
  };
  expect(createCityPickerContents(keyByCityId(input))).toEqual({
    useGroups: true,
    groups: [
      {
        label: "Official maps",
        cities: [
          {
            id: "city1-ny",
            name: "City 1, NY",
            nicknames: [],
            state: { code: "NY", name: "New York State" },
          },
        ],
      },
      {
        label: "Community maps",
        cities: [
          {
            id: "new-york-ny",
            name: "New York, NY",
            nicknames: ["NY", "NYC", "New York City"],
            state: { code: "NY", name: "New York State" },
          },
        ],
      },
    ],
  });
});

test("every city is in the list", async ({ page }) => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  await openMap(page);
  const listed = await page.locator(".choices__item--choice").allTextContents();
  // The list is in two groups, and the data is not.
  expect(listed.sort()).toEqual(names.sort());
});

test("the picker highlights the current city every time it opens", async ({
  page,
}) => {
  await openMap(page);
  const highlighted = page.locator(".choices__item--choice.is-highlighted");
  // The list opens under the mouse, which highlights a city only once it moves.
  await page.click(".change-city-button");
  // A key pressed before the picker finishes opening is undone. Only an open picker sets this attribute.
  await expect(page.locator(".choices__input--cloned")).toHaveAttribute(
    "aria-activedescendant",
    /./,
  );
  await expect(highlighted).toHaveText("Atlanta, GA");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".city-picker")).toBeHidden();

  await page.keyboard.press("Enter");
  await expect(highlighted).toHaveText("Aurora, CO");
});

test("closing the picker clears its search", async ({ page }) => {
  await openMap(page);
  const search = page.locator(".choices__input--cloned");
  const aurora = page.locator(".choices__item--choice", {
    hasText: "Aurora, CO",
  });
  await page.click(".change-city-button");
  await search.fill("Atlanta");
  await expect(aurora).toBeHidden();
  // The city that is already on screen, so that the picker has nothing to change.
  await page.click('.choices__item--choice >> text="Atlanta, GA"');
  await expect(search).toBeHidden();

  await page.click(".change-city-button");
  await expect(search).toHaveValue("");
  await expect(aurora).toBeVisible();
});

test("the picker's search lists every match, and Enter moves the map to the best", async ({
  page,
}) => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  await openMap(page);
  const search = page.getByRole("searchbox", {
    name: "Find a city or state",
  });
  const matches = page.locator(".choices__item--choice");
  await page.click(".change-city-button");
  await search.fill("California");
  await expect(matches).toHaveText(names.filter((name) => name.endsWith("CA")));

  // Not the first in the alphabet of those that match.
  await search.fill("New York");
  await expect(matches.first()).toHaveText("New York, NY");
  await page.keyboard.press("Enter");
  await expectCity(page, "New York, NY");
  await expectOnScreen(page, "new-york-ny");
});

test("the picker says when no city matches", async ({ page }) => {
  await openMap(page);
  await page.click(".change-city-button");
  await page.locator(".choices__input--cloned").fill("Boise");
  await expect(page.locator(".choices__list--dropdown")).toHaveText(
    "No matching cities",
  );
});

test("the picker closes without changing the city, and gives the focus back", async ({
  page,
}) => {
  await openMap(page);
  const openButton = page.getByRole("button", { name: "Change city" });
  const search = page.getByRole("searchbox", { name: "Find a city or state" });
  const waysToClose = [
    () => page.keyboard.press("Escape"),
    () => page.keyboard.press("Tab"),
    () => page.getByRole("button", { name: "close the list" }).click(),
  ];
  for (const close of waysToClose) {
    await openButton.click();
    await expect(search).toBeFocused();
    await close();
    await expect(search).toBeHidden();
    await expect(openButton).toBeFocused();
  }
  await expectCity(page, "Atlanta, GA");
});

test("the picker does not take the focus from what closed it", async ({
  page,
}) => {
  await openMap(page);
  const search = page.getByRole("searchbox", { name: "Find a city or state" });
  const shareButton = page.getByRole("button", { name: "copy link" });
  await page.click(".change-city-button");
  await expect(search).toBeFocused();
  await shareButton.click();
  await expect(search).toBeHidden();
  await expect(shareButton).toBeFocused();
});

test("the picker's whole list fits on a short map", async ({ page }) => {
  // A phone in landscape, without the browser's own bars.
  await page.setViewportSize({ width: 844, height: 340 });
  await openMap(page);
  await page.click(".change-city-button");
  await expect(page.locator(".city-picker")).toBeInViewport({ ratio: 1 });
  const lastCity = page.locator(".choices__item--choice").last();
  await lastCity.scrollIntoViewIfNeeded();
  await expect(lastCity).toBeInViewport({ ratio: 1 });
});
