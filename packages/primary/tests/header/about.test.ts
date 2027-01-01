import { expect, test } from "@playwright/test";

import { openMap } from "@prn-parking-lots/shared/tests/mapUtils.ts";

test("the About popup can be opened and closed", async ({ page }) => {
  await openMap(page);
  const openButton = page.getByRole("button", {
    name: "toggle a popup describing the map",
  });
  const popup = page.getByRole("dialog", { name: "about the map" });
  await expect(popup).toBeHidden();

  await openButton.click();
  await popup.getByRole("heading", { name: "FAQ" }).click();
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "close the about popup" }).click();
  await expect(popup).toBeHidden();

  await openButton.click();
  await expect(popup).toBeVisible();
  // Outside the popup.
  await page.mouse.click(5, 5);
  await expect(popup).toBeHidden();
});
