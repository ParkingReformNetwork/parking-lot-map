import { expect, test } from "@playwright/test";
import { keyByCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";

import { createCityId, findCityId } from "../src/cityId";

// The ID differs from the one that the name would give, `mc-shoup-tx`.
const STATS = keyByCityId({
  "mcshoup-tx": {
    name: "McShoup, TX",
    percentage: 25,
    population: 42412,
  },
});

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
  test("makes the ID from the name", () => {
    expect(createCityId(STATS, "St. Shoup Village, AZ")).toEqual(
      "st-shoup-village-az",
    );
  });

  test("errors if the name is taken", () => {
    expect(() => createCityId(STATS, "McShoup, TX")).toThrow(
      "'McShoup, TX' is already on the map, with the ID 'mcshoup-tx'.",
    );
  });

  test("errors if the ID is taken by another name", () => {
    expect(() => createCityId(STATS, "Mcshoup, TX")).toThrow(
      "'McShoup, TX' is already on the map, with the ID 'mcshoup-tx'.",
    );
  });
});
