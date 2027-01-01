import { expect, test } from "@playwright/test";

import createDropdownRequest from "../src/js/dropdownRequest";

test("createDropdownRequest", () => {
  const common = {
    percentage: "",
    population: "",
    transitStation: null,
    county: "Hartford County",
  };
  const input = {
    city1: {
      ...common,
      name: "City 1",
    },
    city2: {
      ...common,
      name: "City 2",
    },
  };
  const commonExpected = {
    nicknames: [],
    state: { code: "CT", name: "Connecticut" },
    county: "Hartford County",
  };
  expect(createDropdownRequest(input)).toEqual({
    useGroups: false,
    value: [
      { ...commonExpected, id: "city1", name: "City 1" },
      { ...commonExpected, id: "city2", name: "City 2" },
    ],
  });
});
