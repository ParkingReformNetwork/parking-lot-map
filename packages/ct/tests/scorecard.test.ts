import { expect, test } from "@playwright/test";
import { formatHeader } from "@prn-parking-lots/shared/src/js/scorecard.ts";

import formatScorecard from "../src/js/scorecard.ts";

test.describe("formatScorecard", () => {
  test("full stats", () => {
    const result = formatScorecard({
      name: "Hartford - rail station",
      percentage: 25,
      population: 42412,
      transitStation: "Bethel",
      county: "Fairfield County",
    });
    expect(result).toEqual({
      ...formatHeader({
        name: "Hartford - rail station",
        percentage: 25,
        boundaryDescription: "district",
      }),
      isCommunityMaintained: false,
      listEntries: [
        "42,412 city residents",
        "Transit station: Bethel",
        "Fairfield County",
      ],
    });
  });

  test("minimum stats", () => {
    const { listEntries } = formatScorecard({
      name: "Hartford - rail station",
      percentage: 25,
      population: 42412,
      transitStation: null,
      county: "Fairfield County",
    });
    expect(listEntries).toEqual(["42,412 city residents", "Fairfield County"]);
  });
});
