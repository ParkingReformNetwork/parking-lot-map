import { expect, test } from "@playwright/test";

import { openMap } from "@prn-parking-lots/shared/tests/mapUtils.ts";

test("the satellite button switches to the satellite images and back", async ({
  page,
}) => {
  await openMap(page);
  const button = page.getByRole("button", { name: "Satellite images" });
  const attribution = page.locator(".leaflet-control-attribution");
  await expect(button).toHaveAttribute("aria-pressed", "false");

  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(attribution).toContainText("Google Maps");
  await expect(attribution).not.toContainText("Stadia Maps");

  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(attribution).toContainText("Stadia Maps");
  await expect(attribution).not.toContainText("Google Maps");
});
