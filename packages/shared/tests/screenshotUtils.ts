import {
  expect,
  type FrameLocator,
  type Locator,
  type Page,
} from "@playwright/test";

/** Wait for the parking lots, which load after the page. */
export async function waitForLots(page: Page | FrameLocator): Promise<void> {
  await expect(page.locator(".parking-lot").first()).toBeAttached();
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
    // The size can depend on the font.
    await document.fonts.ready;
    const { width, height } = element.getBoundingClientRect();
    document.body.style.visibility = "hidden";
    Object.assign(element.style, {
      visibility: "visible",
      position: "fixed",
      inset: "20px auto auto 20px",
      margin: "0",
      width: `${width}px`,
      minHeight: "0",
      height: `${height}px`,
    });
  });
  await expect(part).toHaveScreenshot(image);
}
