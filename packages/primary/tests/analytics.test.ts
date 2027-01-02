import { expect, test } from "@playwright/test";

test("analytics commands are queued in the format gtag.js requires", async ({
  page,
}) => {
  await page.goto("");

  const entries = await page.evaluate(() =>
    (window as any).dataLayer.map((entry: ArrayLike<unknown>) => ({
      type: Object.prototype.toString.call(entry),
      command: entry[0],
    })),
  );

  // gtag.js silently ignores plain arrays, so each entry must be an `Arguments` object.
  expect(entries).toEqual([
    { type: "[object Arguments]", command: "js" },
    { type: "[object Arguments]", command: "config" },
  ]);
});

test("the map does not wait for analytics", async ({ page }) => {
  // Never answer the request.
  await page.route(/googletagmanager\.com/, () => {});
  const analyticsRequest = page.waitForRequest(/googletagmanager\.com\/gtag/);

  await page.goto("");

  await expect(page.locator(".scorecard-container")).toBeVisible();
  await analyticsRequest;
});
