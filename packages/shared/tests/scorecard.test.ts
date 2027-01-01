import { expect, test } from "@playwright/test";

import { formatHeader } from "../src/js/scorecard.ts";

test("formatHeader", () => {
  const result = formatHeader({
    name: "My City",
    percentage: 25,
    boundaryDescription: "downtown",
  });
  expect(result).toEqual({
    title: "Parking lots in My City",
    percentageLine: "25% of the downtown is off-street parking",
  });
});
