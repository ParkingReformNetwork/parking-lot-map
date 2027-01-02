import { expect, test } from "@playwright/test";

import { describeComparison } from "../src/js/comparison.ts";

test.describe("describeComparison", () => {
  const percentages = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

  for (const { percentage, expected } of [
    {
      percentage: 17.5,
      expected: "More parking than 8 of 10 cities of similar size",
    },
    {
      percentage: 13.5,
      expected: "Less parking than 6 of 10 cities of similar size",
    },
    {
      percentage: 20,
      expected: "More parking than all 10 cities of similar size",
    },
    {
      percentage: 0.4,
      expected: "Less parking than all 10 cities of similar size",
    },
    {
      percentage: 14.5,
      expected: "In the middle of 10 cities of similar size",
    },
  ]) {
    test(`${percentage}%: ${expected}`, () => {
      expect(
        describeComparison(
          percentage,
          percentages,
          "10 cities of similar size",
        ),
      ).toBe(expected);
    });
  }

  test("doesn't count a city with the same percentage", () => {
    expect(
      describeComparison(18, percentages, "10 cities of similar size"),
    ).toBe("More parking than 8 of 10 cities of similar size");
  });
});
