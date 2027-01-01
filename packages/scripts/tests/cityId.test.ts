import { expect, test } from "@playwright/test";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";

import { createCityId, findCityId } from "../src/cityId";

// The ID differs from the one that the name would give, `mc-shoup-tx`.
const STATS = {
  [parseCityId("mcshoup-tx")]: {
    name: "McShoup, TX",
    percentage: 25,
    population: 42412,
  },
};

test.describe("findCityId()", () => {
  test("takes the ID from the data, not from the name", () => {
    expect(findCityId(STATS, "McShoup, TX")).toEqual("mcshoup-tx");
  });

  test("errors if the city is not on the map", () => {
    expect(() => findCityId(STATS, "Mcshoup, TX")).toThrow(
      /'Mcshoup, TX' is not on the map.*'add-city' for a new city/,
    );
  });
});

test.describe("createCityId()", () => {
  for (const [name, id] of [
    ["Tempe, AZ", "tempe-az"],
    ["TEMPE, AZ", "tempe-az"],
    ["Saint Shoup Village, AZ", "saint-shoup-village-az"],
    ["St. Shoup Village, AZ", "st-shoup-village-az"],
    ["No state", "no-state"],
    ["Hartford - rail station", "hartford-rail-station"],
  ]) {
    test(`turns '${name}' into '${id}'`, () => {
      expect(createCityId(STATS, name)).toEqual(id);
    });
  }

  test("errors if the name is taken", () => {
    expect(() => createCityId(STATS, "McShoup, TX")).toThrow(
      /'McShoup, TX' is already on the map/,
    );
  });

  test("errors if the ID is taken by another name", () => {
    expect(() => createCityId(STATS, "Mcshoup, TX")).toThrow(
      /'McShoup, TX' is already on the map/,
    );
  });
});
