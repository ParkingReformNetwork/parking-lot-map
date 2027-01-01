import { expect, test } from "@playwright/test";

import { formatReformLine } from "@prn-parking-lots/shared/src/js/city-ui/scorecard.ts";

import formatScorecard from "../src/js/scorecard.ts";

test.describe("formatScorecard", () => {
  test("full stats", () => {
    const result = formatScorecard({
      name: "Hartford, CT",
      percentage: "25%",
      population: "42,412",
      reforms: "adopted",
      url: "https://parkingreform.org",
      cityType: "suburb",
      urbanizedAreaPopulation: "104,241",
      parkingScore: "88",
      contribution: "email@parkingreform.org",
    });
    expect(result).toEqual({
      title: "Parking lots in Hartford, CT",
      percentageLine: "25% of the central city is off-street parking",
      isCommunityMaintained: true,
      listEntries: [
        "88/100 parking score (lower is better)",
        "City type: suburb",
        "42,412 city residents",
        "104,241 urbanized area residents",
        formatReformLine("adopted", "https://parkingreform.org"),
        `<a href="mailto:email@parkingreform.org">Email data maintainer</a>`,
      ],
    });
  });

  test("minimal stats", () => {
    const result = formatScorecard({
      name: "Hartford, CT",
      percentage: "25%",
      population: "42,412",
      reforms: null,
      url: null,
      cityType: "suburb",
      urbanizedAreaPopulation: "104,241",
      parkingScore: null,
      contribution: null,
    });
    expect(result).toEqual({
      title: "Parking lots in Hartford, CT",
      percentageLine: "25% of the central city is off-street parking",
      isCommunityMaintained: false,
      listEntries: [
        "City type: suburb",
        "42,412 city residents",
        "104,241 urbanized area residents",
      ],
    });
  });
});
