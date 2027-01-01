import { expect, test } from "@playwright/test";

import { parseCityIdFromJson } from "../src/js/model/cityId";

test("parseCityIdFromJson() extracts the city", () => {
  expect(parseCityIdFromJson("Tempe, AZ")).toEqual("tempe-az");
  expect(parseCityIdFromJson("TEMPE, AZ")).toEqual("tempe-az");
  expect(parseCityIdFromJson("Saint Shoup Village, AZ")).toEqual(
    "saint-shoup-village-az",
  );
  expect(parseCityIdFromJson("St. Shoup Village, AZ")).toEqual(
    "st-shoup-village-az",
  );
  expect(parseCityIdFromJson("No state")).toEqual("no-state");
  expect(parseCityIdFromJson("Hartford - rail station")).toEqual(
    "hartford-rail-station",
  );
});
