import { expect, test } from "@playwright/test";

import { formatHeader } from "../src/js/scorecard.ts";

test("formatHeader", () => {
  const result = formatHeader({
    name: "My City",
    percentage: 25,
    boundaryDescription: "downtown",
  });
  expect(result).toEqual({
    name: "My City",
    percentage: "25%",
    percentageDescription: "of the downtown is parking, excluding streets",
  });
});
