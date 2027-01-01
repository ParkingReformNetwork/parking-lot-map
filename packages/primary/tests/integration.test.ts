import { expect, type FrameLocator, type Page, test } from "@playwright/test";

import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import {
  getAllCityPickerValues,
  getCurrentCity,
  loadMap,
  readCityStats,
  setZoom,
  zoomOut,
} from "@prn-parking-lots/shared/tests/integrationUtils.ts";

import type { CityStats } from "../src/js/types";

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

test("the picker highlights the current city every time it opens", async ({
  page,
}) => {
  await loadMap(page);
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
  await loadMap(page);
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
  await loadMap(page);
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
  await expect(page.locator(".scorecard-title")).toHaveText(
    "Parking lots in New York, NY",
  );
});

test("the picker says when no city matches", async ({ page }) => {
  await loadMap(page);
  await page.click(".choices");
  await page.locator(".choices__input--cloned").fill("Boise");
  await expect(page.locator(".choices__list--dropdown")).toHaveText(
    "No matching cities",
  );
});

test("correctly load the city score card", async ({ page }) => {
  let albanyLoaded = false;
  page.route("**/*", (route) => {
    const requestUrl = route.request().url();
    if (requestUrl.includes("albany-ny")) {
      albanyLoaded = true;
    }
    route.continue();
  });

  await page.goto("/");
  expect(albanyLoaded).toBe(false);
  await page.waitForSelector(".choices");

  await page.click(".choices");
  await page.click('.choices__item--choice >> text="Albany, NY"');
  await page.waitForFunction(() => {
    const titleElement = document.querySelector(".scorecard-title");
    return (
      titleElement && titleElement.textContent === "Parking lots in Albany, NY"
    );
  });

  await page.locator(".scorecard-accordion-toggle").click();

  const [contentLines, cityPickerValue] = await page.evaluate(async () => {
    const cityChoice: HTMLSelectElement | null =
      document.querySelector("#city-picker");
    const cityPickerValue2 = cityChoice?.value;

    const lines = Array.from(
      document.querySelectorAll(
        ".scorecard-container p, .scorecard-container li",
      ),
    )
      .filter(
        (el) =>
          el instanceof HTMLParagraphElement || el instanceof HTMLLIElement,
      )
      .map((p) => p.textContent?.trim() || "");
    return [lines, cityPickerValue2];
  });

  expect(albanyLoaded).toBe(true);
  expect(cityPickerValue).toEqual("albany-ny");

  const cityStats = await readCityStats<CityStats>();
  const albanyExpected = cityStats[parseCityId("albany-ny")];
  const expectedLines = new Set([
    `${albanyExpected.percentage} of the central city is off-street parking`,
    `${albanyExpected.parkingScore}/100 parking score (lower is better)`,
    `City type: ${albanyExpected.cityType}`,
    `${albanyExpected.population} city residents`,
    `${albanyExpected.urbanizedAreaPopulation} urbanized area residents`,
    `Parking reforms ${albanyExpected.reforms} (details )`,
  ]);
  expect(new Set(contentLines)).toEqual(expectedLines);
});

test("the score card's details stay open when the city changes", async ({
  page,
}) => {
  await loadMap(page, "#city=arcata-ca");
  const communityWarning = page.getByText("Community-maintained map");
  await expect(communityWarning).toBeVisible();
  await page.getByText("Additional details").click();

  await page.click(".choices");
  await page.click('.choices__item--choice >> text="Albany, NY"');

  await expect(page.locator(".scorecard-title")).toHaveText(
    "Parking lots in Albany, NY",
  );
  await expect(page.getByText("City type:")).toBeVisible();
  await expect(communityWarning).toBeHidden();
});

test.describe("the layers menu on a small touchscreen", () => {
  test.use({ viewport: { width: 335, height: 600 }, hasTouch: true });

  test("opens over the score card", async ({ page }) => {
    await loadMap(page);
    const layersControl = page.locator(".leaflet-control-layers");
    await layersControl.tap();
    await layersControl.getByRole("radio", { name: "Google Maps" }).tap();

    // `locator.tap()` would scroll the map until nothing covers the text.
    const text = await layersControl.getByText("High contrast").boundingBox();
    await page.touchscreen.tap(
      text!.x + text!.width / 2,
      text!.y + text!.height / 2,
    );
    await expect(
      layersControl.getByRole("radio", { name: "High contrast" }),
    ).toBeChecked();
  });

  test("keeps the chosen layer when it is opened again", async ({ page }) => {
    await loadMap(page);
    const layersControl = page.locator(".leaflet-control-layers");
    const googleMaps = layersControl.getByRole("radio", {
      name: "Google Maps",
    });
    await layersControl.tap();
    await googleMaps.tap();
    await expect(googleMaps).toBeChecked();
    await page.locator("#map").tap({ position: { x: 300, y: 450 } });
    await expect(googleMaps).toBeHidden();

    await layersControl.tap();
    await expect(googleMaps).toBeChecked();
  });
});

test.describe("the share feature", () => {
  test("share button writes the URL to the clipboard", async ({ browser }) => {
    const context = await browser.newContext();
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const page = await context.newPage();
    await loadMap(page);

    await page.click(".header-share-icon-container");
    const firstCityClipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(firstCityClipboardText).toContain("/#city=atlanta-ga");

    // Check that the share button works when changing the city, too.
    // This is a regression test.
    await page.waitForSelector(".choices");
    await page.click(".choices");
    await page.click('.choices__item--choice >> text="Anchorage, AK"');
    await page.waitForFunction(() => {
      const titleElement = document.querySelector(".scorecard-title");
      return (
        titleElement &&
        titleElement.textContent === "Parking lots in Anchorage, AK"
      );
    });

    await page.click(".header-share-icon-container");
    const secondCityClipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(secondCityClipboardText).toContain("/#city=anchorage-ak");

    // Also ensure the full-screen icon link is updated.
    const href = await page
      .locator(".header-full-screen-icon-container")
      .getAttribute("href");
    expect(href).toContain("/#city=anchorage-ak");
  });

  test.describe("in another site's iframe", () => {
    // The FAQ's code used to lack `allow="clipboard-write"`, so there are embeds where the browser blocks
    // `navigator.clipboard`.
    async function embedMap(
      page: Page,
      baseURL: string,
    ): Promise<FrameLocator> {
      // `localhost` counts as another site than `127.0.0.1`, where the map is. The server has to answer for it:
      // Chromium doesn't let a page from `route.fulfill()` embed anything from this computer.
      await page.goto(baseURL.replace("127.0.0.1", "localhost"));
      await page.setContent(
        `<iframe src="${baseURL}" width="100%" height="525px"></iframe>`,
      );
      const map = page.frameLocator("iframe");
      await expect(map.locator(".scorecard-title")).toBeVisible();
      return map;
    }

    test("the button copies the link", async ({ page, context, baseURL }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const map = await embedMap(page, baseURL!);

      await map.getByRole("button", { name: "copy link" }).click();

      await expect(map.locator(".share-check-icon")).toBeVisible();
      await expect(map.getByRole("status")).toHaveText("Link copied");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(
        `${baseURL}/#city=atlanta-ga`,
      );
    });

    test("a copy that fails shows no tick", async ({ page, baseURL }) => {
      await page.addInitScript(() => {
        document.execCommand = () => false;
      });
      const map = await embedMap(page, baseURL!);

      await map.getByRole("button", { name: "copy link" }).click();

      await expect(map.getByRole("status")).toHaveText(
        "Couldn't copy the link",
      );
      await expect(map.locator(".share-check-icon")).toBeHidden();
    });
  });

  test("loading from a share link works", async ({ page }) => {
    // Regression test of https://github.com/ParkingReformNetwork/parking-lot-map/issues/10.
    await loadMap(page, "#city=fort-worth-tx");
    const { scorecardTitle, cityId } = await getCurrentCity(page);
    expect(scorecardTitle).toEqual("Parking lots in Fort Worth, TX");
    expect(cityId).toEqual("fort-worth-tx");
  });

  test("loading from a bad share link falls back to default city", async ({
    page,
  }) => {
    await loadMap(page, "#city=bad-city");
    const { scorecardTitle, cityId } = await getCurrentCity(page);
    expect(scorecardTitle).toEqual("Parking lots in Atlanta, GA");
    expect(cityId).toEqual("atlanta-ga");
  });
});

test.describe("the address bar", () => {
  test("keeps the chosen city after a reload", async ({ page, baseURL }) => {
    await loadMap(page);
    const title = page.locator(".scorecard-title");
    await expect(title).toHaveText("Parking lots in Atlanta, GA");
    expect(page.url()).toEqual(`${baseURL}/`);

    await page.click(".choices");
    await page.click('.choices__item--choice >> text="Anchorage, AK"');
    await expect(page).toHaveURL(`${baseURL}/#city=anchorage-ak`);

    await page.reload();
    await expect(title).toHaveText("Parking lots in Anchorage, AK");
  });

  test("moves the map when it is edited", async ({ page }) => {
    const editAddress = (hash: string) =>
      page.evaluate((newHash) => {
        window.location.hash = newHash;
      }, hash);
    await loadMap(page, "#city=tucson-az");
    const title = page.locator(".scorecard-title");

    await editAddress("city=anchorage-ak");
    await expect(title).toHaveText("Parking lots in Anchorage, AK");
    await expect(page.locator("#anchorage-ak")).toBeInViewport();

    // An unknown city is ignored, and going back still works after it.
    await editAddress("city=bad-city");
    await expect(page).toHaveURL(/#city=bad-city$/);
    await expect(title).toHaveText("Parking lots in Anchorage, AK");
    await page.goBack();
    await page.goBack();
    await expect(title).toHaveText("Parking lots in Tucson, AZ");
  });
});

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

test.describe("auto-focus city", () => {
  test("clicking on city boundary close view", async ({ page }) => {
    await loadMap(page);
    await zoomOut(page, 6);

    // Bring Birmingham into view, but keep Atlanta closest to the center so that only the click can change the city.
    await dragMap(page, 400);
    await expect(page.locator(".scorecard-title")).toHaveText(
      "Parking lots in Atlanta, GA",
    );

    // Click on Birmingham boundary.
    const city = page.locator("#birmingham-al");
    await city.click({ force: true });

    await expect(page.locator(".scorecard-title")).toHaveText(
      "Parking lots in Birmingham, AL",
    );
    expect(await page.locator("#birmingham-al").isVisible()).toBe(true);
  });

  test("clicking on a city boundary shows the city as on the first load", async ({
    page,
  }) => {
    const readView = () =>
      page.evaluate(() => {
        const { map } = window.mapTestHandles!;
        const { lat, lng } = map.getCenter();
        return `${lat.toFixed(3)}, ${lng.toFixed(3)}, zoom ${map.getZoom()}`;
      });
    await loadMap(page);
    const firstView = await readView();

    // Close enough that Leaflet animates the way back.
    await zoomOut(page, 3);
    expect(await readView()).not.toEqual(firstView);
    await page.locator("#atlanta-ga").click({ force: true });

    await expect.poll(readView).toEqual(firstView);
  });

  test("clicking on city boundary doesn't impact zoom out", async ({
    page,
  }) => {
    await loadMap(page);

    // Zoom out far enough that boundary clicks are ignored.
    await zoomOut(page, 10);

    // Click on Birmingham boundary.
    await page.locator("#birmingham-al").click({ force: true });

    // Scorecard should stay the default of Atlanta. The boundary-click handler
    // runs synchronously, so if it were going to change the city it already has.
    const { scorecardTitle } = await getCurrentCity(page);
    expect(scorecardTitle).toEqual("Parking lots in Atlanta, GA");
  });
});

test("scorecard pulls up city closest to center", async ({ page }) => {
  await loadMap(page);
  await zoomOut(page, 6);

  // Drag map until Birmingham is closer to the center than Atlanta.
  await dragMap(page, 600);

  await expect(page.locator(".scorecard-title")).toHaveText(
    "Parking lots in Birmingham, AL",
  );
  const { cityId } = await getCurrentCity(page);
  expect(cityId).toEqual("birmingham-al");
});

test("map only loads parking lots that are in view and large enough to see", async ({
  page,
}) => {
  const requestedUrls: string[] = [];
  page.on("request", (request) => requestedUrls.push(request.url()));
  const isRequested = (cityId: string) =>
    requestedUrls.some((url) => url.includes(cityId));

  await loadMap(page, "#city=columbus-oh");

  // Dayton and Cincinnati are both in view, but too small.
  await setZoom(page, 8);
  expect(isRequested("dayton-oh")).toBe(false);

  // Now only Dayton is in view. Once its lots arrive, any request for Cincinnati would have been seen, including
  // one from the zoom before.
  const daytonResponse = page.waitForResponse(/dayton-oh/);
  await setZoom(page, 9);
  await daytonResponse;
  expect(isRequested("cincinnati-oh")).toBe(false);
});

test("a city whose parking lots didn't load says so, and can be reloaded", async ({
  page,
}) => {
  const chooseCity = async (name: string) => {
    await page.click(".choices");
    await page.click(`.choices__item--choice >> text="${name}"`);
    await expect(page.locator(".scorecard-title")).toHaveText(
      `Parking lots in ${name}`,
    );
  };
  const message = page.getByText(
    "We couldn't load the parking lots in this area.",
  );
  await page.route(/albany-ny/, (route) => route.abort());
  await loadMap(page);

  await chooseCity("Albany, NY");
  await expect(message).toBeVisible();
  await chooseCity("Anchorage, AK");
  await expect(message).toBeHidden();
  await chooseCity("Albany, NY");
  await expect(message).toBeVisible();

  await page.unroute(/albany-ny/);
  const albanyResponse = page.waitForResponse(/albany-ny/);
  await page.getByRole("button", { name: "Reload the map" }).click();
  await albanyResponse;
  await expect(page.locator(".scorecard-title")).toHaveText(
    "Parking lots in Albany, NY",
  );
  await expect(message).toBeHidden();
});
