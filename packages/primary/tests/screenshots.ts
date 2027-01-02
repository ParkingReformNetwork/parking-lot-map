// Each look is captured once. The images of the whole page show how its parts fit together at each size, and the others
// show one part each.
import { expect, test } from "@playwright/test";
import { openMap } from "@prn-parking-lots/shared/tests/mapUtils.ts";
import {
  expectPartToMatch,
  waitForLots,
} from "@prn-parking-lots/shared/tests/screenshotUtils.ts";

test.describe("the whole page", () => {
  test.describe("on a computer", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("fits together", async ({ page }) => {
      await openMap(page);
      await waitForLots(page);
      await expect(page).toHaveScreenshot("page-computer.png");
    });
  });

  test("fits together on a phone", async ({ page }) => {
    await openMap(page);
    await waitForLots(page);
    await expect(page).toHaveScreenshot("page-phone.png");
  });

  test("shows the satellite images through the parking lots", async ({
    page,
  }) => {
    await openMap(page);
    await waitForLots(page);
    await page.locator(".leaflet-control-layers").hover();
    await page.getByRole("radio", { name: "Satellite" }).click();
    // The menu closes when the mouse leaves it.
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot("page-satellite.png");
  });

  test.describe("in an article", () => {
    // Between two of `_breakpoints.scss`, and at the height that the About popup recommends.
    test.use({ viewport: { width: 600, height: 525 } });

    test("has a full-screen button", async ({ page, baseURL }) => {
      // Chromium lets only a page from this computer embed another one.
      await page.goto("");
      await page.setContent(
        `<iframe src="${baseURL}" style="position: fixed; inset: 0; width: 100%; height: 100%; border: 0"></iframe>`,
      );
      await waitForLots(page.frameLocator("iframe"));
      await expect(page).toHaveScreenshot("page-embed.png");
    });
  });
});

test("score card with its details open", async ({ page }) => {
  // So tall that the details don't scroll.
  await page.setViewportSize({ width: 390, height: 1000 });
  await openMap(page);
  await page.click(".scorecard-details-toggle");
  await expectPartToMatch(
    page.locator(".scorecard-container"),
    "scorecard-details.png",
  );
});

test("score card of a community map without a score", async ({ page }) => {
  await openMap(page, "#city=arcata-ca");
  await page.click(".scorecard-details-toggle");
  await expectPartToMatch(
    page.locator(".scorecard-container"),
    "scorecard-details-community.png",
  );
});

test("score card whose details scroll", async ({ page }) => {
  // A phone in landscape.
  await page.setViewportSize({ width: 844, height: 340 });
  await openMap(page);
  await page.click(".scorecard-details-toggle");
  await expectPartToMatch(
    page.locator(".scorecard-container"),
    "scorecard-details-scroll.png",
  );
});

test("score card of a city whose parking lots didn't load", async ({
  page,
}) => {
  await page.route(/atlanta-ga/, (route) => route.abort());
  await openMap(page);
  await expect(
    page.getByRole("button", { name: "Reload the map" }),
  ).toBeVisible();
  await expectPartToMatch(
    page.locator(".scorecard-container"),
    "scorecard-lots-error.png",
  );
});

test("city picker", async ({ page }) => {
  await openMap(page);
  await page.click(".change-city-button");
  const list = page.locator(".city-picker");
  // Keep a few cities of each group. Otherwise, adding a city would change the image.
  await list.locator(".choices__item--choice").evaluateAll(
    (items, kept) => {
      for (const item of items) {
        if (!kept.includes(item.textContent!.trim())) item.remove();
      }
    },
    ["Albany, NY", "Atlanta, GA", "Arcata, CA"],
  );
  await expectPartToMatch(list, "picker.png");
});

test("about popup", async ({ page }) => {
  // So tall that the popup doesn't scroll, and the image shows all of it.
  await page.setViewportSize({ width: 335, height: 2000 });
  await openMap(page);
  await page.click(".about-button");
  await page.getByText("What does the map show?").click();
  await expectPartToMatch(page.locator(".about-popup"), "about.png");
});

test("layers menu", async ({ page }) => {
  await openMap(page);
  // Not with the mouse, since the menu closes when it leaves.
  await page.locator(".leaflet-control-layers-toggle").dispatchEvent("click");
  await expectPartToMatch(
    page.locator(".leaflet-control-layers"),
    "layers.png",
  );
});
