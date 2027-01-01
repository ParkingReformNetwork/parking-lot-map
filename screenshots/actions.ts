import type { Page } from "@playwright/test";

/** Opens the map without its background, which comes from other sites and can change at any time. */
export async function openMap(page: Page, baseURL: string): Promise<void> {
  await page.route(
    (url) => !url.href.startsWith(baseURL),
    (route) => route.abort(),
  );
  // The parking lots load after the page.
  await page.goto("", { waitUntil: "networkidle" });
}

/** Clicks, then moves the mouse away so that it doesn't highlight anything. */
export async function clickAndLeave(
  page: Page,
  selector: string,
): Promise<void> {
  await page.click(selector);
  await page.mouse.move(0, 0);
}
