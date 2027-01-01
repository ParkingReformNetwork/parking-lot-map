import { expect, test } from "@playwright/test";

import {
  chooseCity,
  expectCity,
  openMap,
  setZoom,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

test("map only loads parking lots that are in view and large enough to see", async ({
  page,
}) => {
  const requestedUrls: string[] = [];
  page.on("request", (request) => requestedUrls.push(request.url()));
  const isRequested = (cityId: string) =>
    requestedUrls.some((url) => url.includes(cityId));

  await openMap(page, "#city=columbus-oh");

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
  const message = page.getByText(
    "We couldn't load the parking lots in this area.",
  );
  await page.route(/albany-ny/, (route) => route.abort());
  await openMap(page);

  await chooseCity(page, "Albany, NY");
  await expect(message).toBeVisible();
  await chooseCity(page, "Anchorage, AK");
  await expect(message).toBeHidden();
  await chooseCity(page, "Albany, NY");
  await expect(message).toBeVisible();

  await page.unroute(/albany-ny/);
  const albanyResponse = page.waitForResponse(/albany-ny/);
  await page.getByRole("button", { name: "Reload the map" }).click();
  await albanyResponse;
  await expectCity(page, "Albany, NY");
  await expect(message).toBeHidden();
});
