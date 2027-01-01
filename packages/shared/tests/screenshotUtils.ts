import {
  expect,
  type FrameLocator,
  type Locator,
  type Page,
} from "@playwright/test";

/** Leaves out the map's background, which other sites serve and can change at any time. */
export async function blockOtherSites(page: Page): Promise<void> {
  await page.route(
    ({ hostname }) => !["127.0.0.1", "localhost"].includes(hostname),
    (route) => route.abort(),
  );
}

export async function openMap(page: Page, hash = ""): Promise<void> {
  await blockOtherSites(page);
  await page.goto(hash);
  // The app shows the score card last, so by now every button works.
  await expect(page.locator(".scorecard-container")).toBeVisible();
}

/** Wait for the parking lots, which load after the page. */
export async function waitForLots(page: Page | FrameLocator): Promise<void> {
  await expect(page.locator('path[fill="#FF0000"]').first()).toBeAttached();
}

/**
 * Compares one part of the page with its image, so that the image changes only when that part does.
 *
 * Everything else is hidden, since it would show around the part's rounded corners. The part also moves to a fixed
 * place, since Chromium draws the same corner a shade differently elsewhere on the page.
 */
export async function expectPartToMatch(
  part: Locator,
  image: string,
): Promise<void> {
  // Otherwise, the mouse highlights whatever is under it.
  await part.page().mouse.move(0, 0);
  await part.evaluate(async (element: HTMLElement) => {
    // The width can depend on the font.
    await document.fonts.ready;
    const { width } = element.getBoundingClientRect();
    document.body.style.visibility = "hidden";
    Object.assign(element.style, {
      visibility: "visible",
      position: "fixed",
      inset: "20px auto auto 20px",
      margin: "0",
      width: `${width}px`,
    });
  });
  await expect(part).toHaveScreenshot(image);
}
