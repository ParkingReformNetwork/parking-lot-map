import { expect, test } from "@playwright/test";
import { openMap } from "@prn-parking-lots/shared/tests/mapUtils.ts";
import { waitForLots } from "@prn-parking-lots/shared/tests/screenshotUtils.ts";

test.use({ viewport: { width: 1280, height: 800 } });

// One image holds all that looks different from the primary app: the words on the score card's buttons, and its details.
test("the whole page, with the score card's details open", async ({ page }) => {
  await openMap(page);
  await waitForLots(page);
  await page.click(".scorecard-details-toggle");
  // Otherwise, the mouse highlights the toggle.
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("page.png");
});
