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
      detailsHtml:
        "<ul><li>42,412 city residents</li><li>Transit station: Bethel</li><li>Fairfield County</li></ul>",
    });
  });

  test("minimum stats", () => {
    const { detailsHtml } = formatScorecard({
      name: "Hartford - rail station",
      percentage: 25,
      population: 42412,
      transitStation: null,
      county: "Fairfield County",
    });
    expect(detailsHtml).toBe(
      "<ul><li>42,412 city residents</li><li>Fairfield County</li></ul>",
    );
  });
});
