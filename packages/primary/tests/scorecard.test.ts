import { expect, test } from "@playwright/test";
import { formatHeader } from "@prn-parking-lots/shared/src/js/scorecard.ts";
import {
  chooseCity,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

import formatScorecard from "../src/js/scorecard.ts";

test.describe("formatScorecard", () => {
  test("full stats", () => {
    const result = formatScorecard({
      name: "Hartford, CT",
      percentage: 25,
      population: 42412,
      reforms: { status: "adopted", url: "https://parkingreform.org" },
      cityType: "suburb",
      urbanizedAreaPopulation: 104241,
      parkingScore: 0,
      maintainerEmail: "email@parkingreform.org",
    });
    expect(result).toEqual({
      ...formatHeader({
        name: "Hartford, CT",
        percentage: 25,
        boundaryDescription: "central city",
      }),
      isCommunityMaintained: true,
      listEntries: [
        "0/100 parking score (lower is better)",
        "City type: suburb",
        "42,412 city residents",
        "104,241 urbanized area residents",
        `Parking reforms adopted (<a class="external-link" title="view parking reform details" href="https://parkingreform.org" target="_blank">details</a>)`,
        `<a href="mailto:email@parkingreform.org">Email data maintainer</a>`,
      ],
    });
  });

  test("minimal stats", () => {
    const { isCommunityMaintained, listEntries } = formatScorecard({
      name: "Hartford, CT",
      percentage: 25,
      population: 42412,
      reforms: null,
      cityType: "suburb",
      urbanizedAreaPopulation: 104241,
      parkingScore: null,
      maintainerEmail: null,
    });
    expect(isCommunityMaintained).toBe(false);
    expect(listEntries).toEqual([
      "City type: suburb",
      "42,412 city residents",
      "104,241 urbanized area residents",
    ]);
  });
});

// Writes 42,412 as 42.412, which the page shouldn't, since it is in English.
test.use({ locale: "de-DE" });

test("the score card changes with the city, and its details stay open", async ({
  page,
}) => {
  await openMap(page, "#city=arcata-ca");
  const communityWarning = page.getByText("Community-maintained map");
  await expect(communityWarning).toBeVisible();
  await page.getByText("Details", { exact: true }).click();
  await expect(page.getByText("City type: suburb")).toBeVisible();
  await expect(page.getByText(/^\d+,\d{3} city residents$/)).toBeVisible();

  await chooseCity(page, "Albany, NY");

  await expect(page.getByText("City type: core")).toBeVisible();
  await expect(communityWarning).toBeHidden();
});
