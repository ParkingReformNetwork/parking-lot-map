import { expect, test } from "@playwright/test";
import { formatHeader } from "@prn-parking-lots/shared/src/js/scorecard.ts";
import {
  chooseCity,
  openMap,
} from "@prn-parking-lots/shared/tests/mapUtils.ts";

import formatScorecard, { explainMissingScore } from "../src/js/scorecard.ts";
import type { CityStats } from "../src/js/types.ts";

const HARTFORD: CityStats = {
  name: "Hartford, CT",
  percentage: 25,
  population: 42412,
  reforms: { status: "adopted", url: "https://parkingreform.org" },
  cityType: "core",
  urbanizedAreaPopulation: 104241,
  parkingScore: 0,
  maintainerEmail: "email@parkingreform.org",
};
const ALBANY: CityStats = { ...HARTFORD, name: "Albany, NY", percentage: 50 };
const BOSTON: CityStats = { ...HARTFORD, name: "Boston, MA", percentage: 40 };

test.describe("formatScorecard", () => {
  test("full stats", () => {
    const { detailsHtml, ...rest } = formatScorecard(HARTFORD, [
      HARTFORD,
      ALBANY,
      BOSTON,
    ]);
    expect(rest).toEqual({
      ...formatHeader({
        name: "Hartford, CT",
        percentage: 25,
        boundaryDescription: "central city",
      }),
      isCommunityMaintained: true,
    });
    for (const part of [
      "Less parking than all 2 cities of similar size",
      "Parking score: 0 of 100",
      `<a class="external-link" href="https://parkingreform.org" target="_blank">Parking reforms adopted</a>`,
      `<a href="mailto:email@parkingreform.org">Email them about a mistake</a>`,
    ]) {
      expect(detailsHtml).toContain(part);
    }
  });

  test("minimal stats", () => {
    const stats = {
      ...HARTFORD,
      reforms: null,
      parkingScore: null,
      maintainerEmail: null,
    };
    const { isCommunityMaintained, detailsHtml } = formatScorecard(stats, [
      stats,
      ALBANY,
      BOSTON,
    ]);
    expect(isCommunityMaintained).toBe(false);
    expect(detailsHtml).toContain(explainMissingScore("core"));
    for (const part of [
      "cities of similar size",
      "Parking score:",
      "Parking reforms",
      "mailto:",
    ]) {
      expect(detailsHtml).not.toContain(part);
    }
  });
});

test("explainMissingScore", () => {
  const tooFewCities =
    "No parking score: we have mapped too few cities of this size to compare.";
  const notTheCenter =
    "No parking score: we compare only cities at the center of their region.";
  expect(["core", "principal", "suburb"].map(explainMissingScore)).toEqual([
    tooFewCities,
    notTheCenter,
    notTheCenter,
  ]);
});

// Writes 42,412 as 42.412, which the page shouldn't, since it is in English.
test.use({ locale: "de-DE" });

test("the score card changes with the city, and its details stay open", async ({
  page,
}) => {
  await openMap(page, "#city=arcata-ca");
  const communityCredit = page.getByText("Data from a community member");
  await expect(communityCredit).toBeVisible();
  await page.getByText("Details", { exact: true }).click();
  await expect(page.getByText(/^No parking score:/)).toBeVisible();
  await expect(page.getByText(/^\d+,\d{3} city residents$/)).toBeVisible();

  await chooseCity(page, "Albany, NY");

  await expect(page.getByText(/^Parking score: \d+ of 100$/)).toBeVisible();
  await expect(communityCredit).toBeHidden();
});

test("the details scroll when the map is too short for them", async ({
  page,
}) => {
  // A phone in landscape.
  await page.setViewportSize({ width: 844, height: 390 });
  await openMap(page);
  const toggle = page.getByText("Details", { exact: true });
  await toggle.click();
  const lastPart = page.getByRole("link", { name: /^Parking reforms/ });
  await lastPart.scrollIntoViewIfNeeded();
  await expect(lastPart).toBeInViewport({ ratio: 1 });
  await expect(toggle).toBeInViewport({ ratio: 1 });
});
