import { expect, test } from "@playwright/test";
import { keyByCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import {
  expectCity,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";
import { readCityStats } from "@prn-parking-lots/shared/tests/readCityStats.ts";

import createCityPickerContents from "../../src/js/cityPicker";
import { NICKNAMES, STATE_NAMES } from "../../src/js/searchTerms";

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

test("every city's name ends with the code of a known state", async () => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  const unknown = names.filter(
    (name) => !((name.split(", ")[1] ?? "") in STATE_NAMES),
  );
  expect(unknown).toEqual([]);
});

test("every nickname belongs to a city on the map", async () => {
  const stats = await readCityStats();
  const unknown = Object.keys(NICKNAMES).filter((id) => !(id in stats));
  expect(unknown).toEqual([]);
});

test("every city is in the list", async ({ page }) => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  await openMap(page);
  const listed = await page.locator(".choices__item--choice").allTextContents();
  // The list is in two groups, and the data is not.
  expect(listed.sort()).toEqual(names);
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

test("the picker highlights the current city every time it opens", async ({
  page,
}) => {
  await openMap(page);
  const highlighted = page.locator(".choices__item--choice.is-highlighted");
  await page.click(".choices");
  // The closed picker already highlights the city, and a key pressed before it finishes opening is undone. Only an
  // open picker sets this attribute.
  await expect(page.locator(".choices__input--cloned")).toHaveAttribute(
    "aria-activedescendant",
    /./,
  );
  await expect(highlighted).toHaveText("Atlanta, GA");
  // With the keyboard, since the mouse highlights whatever is under it.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".choices__list--dropdown")).toBeHidden();

  await page.keyboard.press("Enter");
  await expect(highlighted).toHaveText("Aurora, CO");
});

test("closing the picker clears its search", async ({ page }) => {
  await openMap(page);
  const search = page.locator(".choices__input--cloned");
  const aurora = page.locator(".choices__item--choice", {
    hasText: "Aurora, CO",
  });
  await page.click(".choices");
  await search.fill("Atlanta");
  await expect(aurora).toBeHidden();
  // The city that is already on screen, so that the picker has nothing to change.
  await page.click('.choices__item--choice >> text="Atlanta, GA"');
  await expect(search).toBeHidden();

  await page.click(".choices");
  await expect(search).toHaveValue("");
  await expect(aurora).toBeVisible();
});

test("the picker's search lists every match, and Enter chooses the best", async ({
  page,
}) => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  await openMap(page);
  const search = page.getByRole("searchbox", {
    name: "Find a city or state",
  });
  const matches = page.locator(".choices__item--choice");
  await page.click(".choices");
  await search.fill("California");
  await expect(matches).toHaveText(names.filter((name) => name.endsWith("CA")));

  // Not the first in the alphabet of those that match.
  await search.fill("New York");
  await expect(matches.first()).toHaveText("New York, NY");
  await page.keyboard.press("Enter");
  await expectCity(page, "New York, NY");
});

test("the picker says when no city matches", async ({ page }) => {
  await openMap(page);
  await page.click(".choices");
  await page.locator(".choices__input--cloned").fill("Boise");
  await expect(page.locator(".choices__list--dropdown")).toHaveText(
    "No matching cities",
  );
});
