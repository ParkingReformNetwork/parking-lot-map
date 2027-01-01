// Only what differs from the primary app.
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
