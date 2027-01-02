import { expect, test } from "@playwright/test";
import { formatHeader } from "@prn-parking-lots/shared/src/js/scorecard.ts";

import formatScorecard, { countByPercentage } from "../src/js/scorecard.ts";
import type { CityStats } from "../src/js/types.ts";

const GLENBROOK: CityStats = {
  name: "Stamford - Glenbrook",
  percentage: 34,
  population: 135470,
  transitStation: "Glenbrook",
  county: "Fairfield County",
};
const SPRINGDALE: CityStats = {
  ...GLENBROOK,
  name: "Stamford - Springdale",
  percentage: 36,
};
const AVON: CityStats = {
  ...GLENBROOK,
  name: "Avon - Center",
  percentage: 12,
  transitStation: null,
};
const DANBURY: CityStats = {
  ...GLENBROOK,
  name: "Danbury - Downtown",
  percentage: 20,
};
const ALL_DISTRICTS = [GLENBROOK, SPRINGDALE, AVON, DANBURY];

test.describe("formatScorecard", () => {
  test("a district with a station", () => {
    const { detailsHtml, ...rest } = formatScorecard(GLENBROOK, ALL_DISTRICTS);
    expect(rest).toEqual({
      ...formatHeader({
        name: "Stamford - Glenbrook",
        percentage: 34,
        boundaryDescription: "district",
      }),
      isCommunityMaintained: false,
    });
    for (const part of [
      "More parking than 2 of the other 3 districts",
      "Stamford has 135,470 residents.",
      "Transit station: Glenbrook",
    ]) {
      expect(detailsHtml).toContain(part);
    }
  });

  test("a district without a station", () => {
    const { detailsHtml } = formatScorecard(AVON, ALL_DISTRICTS);
    expect(detailsHtml).toContain(
      "Less parking than all the other 3 districts",
    );
    expect(detailsHtml).not.toContain("Transit station");
  });
});

test("countByPercentage", () => {
  // The highest percentage of one bar, and the lowest of the next, are where a district could land in the wrong one.
  expect(countByPercentage(10, [4, 9, 10, 14, 20])).toEqual([
    { value: 1, isCurrent: false },
    { value: 1, isCurrent: false },
    { value: 2, isCurrent: true },
    { value: 0, isCurrent: false },
    { value: 1, isCurrent: false },
  ]);
});
