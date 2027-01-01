import { expect, test } from "@playwright/test";
import { readCityStats } from "@prn-parking-lots/shared/tests/integrationUtils.ts";
import createCityPickerContents from "../src/js/cityPicker";
import { NICKNAMES, STATE_NAMES } from "../src/js/searchTerms";

test("createCityPickerContents", () => {
  const common = {
    percentage: "",
    cityType: "",
    population: "",
    urbanizedAreaPopulation: "",
    parkingScore: null,
    reforms: "",
    url: null,
  };
  const input = {
    "city1-ny": {
      ...common,
      name: "City 1, NY",
      contribution: null,
    },
    "new-york-ny": {
      ...common,
      name: "New York, NY",
      contribution: "some-email@web.com",
    },
  };
  expect(createCityPickerContents(input)).toEqual({
    useGroups: true,
    groups: [
      {
        label: "Official maps",
        cities: [
          {
            id: "city1-ny",
            name: "City 1, NY",
            nicknames: [],
            state: { code: "NY", name: "New York State" },
          },
        ],
      },
      {
        label: "Community maps",
        cities: [
          {
            id: "new-york-ny",
            name: "New York, NY",
            nicknames: ["NY", "NYC", "New York City"],
            state: { code: "NY", name: "New York State" },
          },
        ],
      },
    ],
  });
});

test("every city's name ends with the code of a known state", async () => {
  const names = Object.values(await readCityStats()).map(({ name }) => name);
  const unknown = names.filter(
    (name) => !((name.split(", ")[1] ?? "") in STATE_NAMES),
  );
  expect(unknown).toEqual([]);
});

test("every nickname belongs to a city on the map", async () => {
  const stats = await readCityStats();
  const unknown = Object.keys(NICKNAMES).filter((id) => !(id in stats));
  expect(unknown).toEqual([]);
});
