import { expect, test } from "@playwright/test";

import { loadMap } from "@prn-parking-lots/shared/tests/integrationUtils.ts";

test("Poppins comes from our own server", async ({ page }) => {
  const googleRequests: string[] = [];
  page.on("request", (request) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) {
      googleRequests.push(request.url());
    }
  });
  await loadMap(page);

  const facesPerWeight = await page.evaluate(() =>
    Promise.all(
      // It rejects if a file fails to load, and is empty if the weight isn't declared.
      [400, 500, 600].map(
        async (weight) =>
          (await document.fonts.load(`${weight} 16px Poppins`)).length,
      ),
    ),
  );

  expect(facesPerWeight).toEqual([1, 1, 1]);
  expect(googleRequests).toEqual([]);
});
