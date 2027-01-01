// Only `page` captures everything. The others capture the one part that they open, so that a change to something else
// doesn't change their images too.
import { expect, test } from "@playwright/test";
import { clickAndLeave, openMap } from "./actions.ts";

test("page", async ({ page, baseURL }) => {
  await openMap(page, baseURL!);
  await expect(page).toHaveScreenshot("page.png");
});

test("score card details", async ({ page, baseURL }) => {
  await openMap(page, baseURL!);
  await clickAndLeave(page, ".scorecard-accordion-toggle");
  await expect(page.locator(".scorecard-container")).toHaveScreenshot(
    "scorecard-details.png",
  );
});

test("parking lots that didn't load", async ({ page, baseURL }) => {
  await openMap(page, baseURL!);
  await page.route(/atlanta-ga/, (route) => route.abort());
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator(".scorecard-container")).toHaveScreenshot(
    "scorecard-lots-error.png",
  );
});

test("city picker", async ({ page, baseURL }) => {
  await openMap(page, baseURL!);
  await clickAndLeave(page, ".choices");
  // The whole list would change whenever someone adds a city near its top.
  await page.keyboard.type("Atlanta, GA");
  await expect(page.locator(".choices__list--dropdown")).toHaveScreenshot(
    "picker.png",
  );
});

test("about popup", async ({ page, baseURL }) => {
  await openMap(page, baseURL!);
  await clickAndLeave(page, ".header-about-icon-container");
  await expect(page.locator(".about-popup")).toHaveScreenshot("about.png");
});

test("layers menu", async ({ page, baseURL }) => {
  await openMap(page, baseURL!);
  const layers = page.locator(".leaflet-control-layers");
  await layers.hover();
  await expect(layers).toHaveScreenshot("layers.png");
});
