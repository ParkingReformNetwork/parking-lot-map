import { expect, type FrameLocator, type Page, test } from "@playwright/test";

import {
  chooseCity,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

const readClipboard = (page: Page) =>
  page.evaluate(() => navigator.clipboard.readText());

test("the share button copies the link to the current city", async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openMap(page);
  const shareButton = page.getByRole("button", { name: "copy link" });

  await shareButton.click();
  await expect
    .poll(() => readClipboard(page))
    .toEqual(`${baseURL}/#city=atlanta-ga`);

  // Regression test: the link used to stay at the first city.
  await chooseCity(page, "Anchorage, AK");
  await shareButton.click();
  await expect
    .poll(() => readClipboard(page))
    .toEqual(`${baseURL}/#city=anchorage-ak`);
});

test.describe("the share button in another site's iframe", () => {
  // The FAQ's code used to lack `allow="clipboard-write"`, so there are embeds where the browser blocks
  // `navigator.clipboard`.
  async function embedMap(page: Page, baseURL: string): Promise<FrameLocator> {
    // `localhost` counts as another site than `127.0.0.1`, where the map is. The server has to answer for it:
    // Chromium doesn't let a page from `route.fulfill()` embed anything from this computer.
    await page.clock.install();
    await page.goto(baseURL.replace("127.0.0.1", "localhost"));
    await page.setContent(
      `<iframe src="${baseURL}" width="100%" height="525px"></iframe>`,
    );
    const map = page.frameLocator("iframe");
    await expect(map.locator(".scorecard-container")).toBeVisible();
    // Otherwise, a slow computer could miss the tick and the announcement, which go away after a second.
    await page.clock.pauseAt(Date.now() + 60_000);
    return map;
  }

  test("copies the link", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const map = await embedMap(page, baseURL!);

    const shareButton = map.getByRole("button", { name: "copy link" });
    await shareButton.click();

    await expect(map.locator(".share-check-icon")).toBeVisible();
    await expect(map.getByRole("status")).toHaveText("Link copied");
    expect(await readClipboard(page)).toEqual(`${baseURL}/#city=atlanta-ga`);
    await expect(shareButton).toBeFocused();

    // Both go away, so that the next copy shows again.
    await page.clock.runFor(1000);
    await expect(map.locator(".share-check-icon")).toBeHidden();
    await expect(map.locator(".share-link-icon")).toBeVisible();
    await expect(map.getByRole("status")).toBeEmpty();
  });

  test("shows no tick when the copy fails", async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      document.execCommand = () => false;
    });
    const map = await embedMap(page, baseURL!);

    await map.getByRole("button", { name: "copy link" }).click();

    await expect(map.getByRole("status")).toHaveText("Couldn't copy the link");
    await expect(map.locator(".share-check-icon")).toBeHidden();
  });
});
