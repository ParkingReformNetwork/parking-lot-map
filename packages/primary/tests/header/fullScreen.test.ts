import { expect, test } from "@playwright/test";

import { chooseCity } from "@prn-parking-lots/shared/tests/mapUtils.ts";

test("the full-screen link in an iframe opens the current city, if it has room", async ({
  page,
  baseURL,
}) => {
  // Chromium lets only a page from this computer embed another one.
  await page.goto("");
  await page.setContent(
    `<iframe src="${baseURL}" width="600" height="525"></iframe>`,
  );
  const map = page.frameLocator("iframe");
  await chooseCity(map, "Anchorage, AK");

  const link = map.getByRole("link", { name: "view fullscreen" });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", `${baseURL}/#city=anchorage-ak`);

  // The smallest embed that we support.
  await page.locator("iframe").evaluate((iframe) => {
    iframe.setAttribute("width", "335");
  });
  await expect(link).toBeHidden();
});
