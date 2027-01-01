import { expect, test } from "@playwright/test";

import { getCity, keyByFileName, parseCityId } from "../src/js/model/cityId.ts";

test("parseCityId() errors if the ID is empty", () => {
  expect(() => parseCityId("")).toThrow("City ID cannot be empty.");
});

test("keyByFileName() takes the ID from each path", () => {
  const modules = {
    "../../data/parking-lots/st-louis-mo.geojson": 1,
    "tempe-az.geojson": 2,
  };
  expect([...keyByFileName(modules)]).toEqual([
    ["st-louis-mo", 1],
    ["tempe-az", 2],
  ]);
});

test("getCity() errors if the city is not on the map", () => {
  expect(() => getCity(new Map(), parseCityId("bad-city"))).toThrow(
    'No city found for city id "bad-city".',
  );
});
