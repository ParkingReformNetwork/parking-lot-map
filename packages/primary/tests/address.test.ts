import { expect, test } from "@playwright/test";

import {
  chooseCity,
  expectCity,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

test.describe("opening a link", () => {
  test("shows its city", async ({ page }) => {
    // Regression test of https://github.com/ParkingReformNetwork/parking-lot-map/issues/10.
    await openMap(page, "#city=fort-worth-tx");
    await expectCity(page, "Fort Worth, TX");
  });

  test("to an unknown city shows the default one", async ({ page }) => {
    await openMap(page, "#city=bad-city");
    await expectCity(page, "Atlanta, GA");
  });
});

test.describe("the address bar", () => {
  test("keeps the chosen city after a reload", async ({ page, baseURL }) => {
    await openMap(page);
    await expectCity(page, "Atlanta, GA");
    expect(page.url()).toEqual(`${baseURL}/`);

    await chooseCity(page, "Anchorage, AK");
    await expect(page).toHaveURL(`${baseURL}/#city=anchorage-ak`);

    await page.reload();
    await expectCity(page, "Anchorage, AK");
  });

  test("moves the map when it is edited", async ({ page }) => {
    const editAddress = (hash: string) =>
      page.evaluate((newHash) => {
        window.location.hash = newHash;
      }, hash);
    await openMap(page, "#city=tucson-az");

    await editAddress("city=anchorage-ak");
    await expectCity(page, "Anchorage, AK");
    await expect(page.locator("#anchorage-ak")).toBeInViewport();

    // An unknown city is ignored, and going back still works after it.
    await editAddress("city=bad-city");
    await expect(page).toHaveURL(/#city=bad-city$/);
    await expectCity(page, "Anchorage, AK");
    await page.goBack();
    await page.goBack();
    await expectCity(page, "Tucson, AZ");
  });
});
