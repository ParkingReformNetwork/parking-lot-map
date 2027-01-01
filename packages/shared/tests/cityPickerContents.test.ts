import { expect, test } from "@playwright/test";
import { convertToChoicesJs } from "../src/js/header/city-picker/cityPickerContents";
import type { SearchableCity } from "../src/js/header/city-picker/citySearch";
import { parseCityId } from "../src/js/model/cityId";

function createCity(id: string, name: string): SearchableCity {
  return {
    id: parseCityId(id),
    name,
    nicknames: [],
    state: { code: "NY", name: "New York" },
  };
}

test.describe("convertToChoicesJs()", () => {
  const city1 = createCity("city1", "City 1");
  const city2 = createCity("city2", "City 2");
  const city3 = createCity("city3", "City 3");

  const city1Choice = { value: "city1", label: "City 1" };
  const city2Choice = { value: "city2", label: "City 2" };
  const city3Choice = { value: "city3", label: "City 3" };

  test("use groups", () => {
    const input = [
      { label: "group 1", cities: [city1] },
      { label: "hidden", cities: [] },
      { label: "group 2", cities: [city2, city3] },
    ];
    expect(convertToChoicesJs({ useGroups: true, groups: input })).toEqual([
      {
        value: "group 1",
        label: "group 1",
        disabled: false,
        choices: [city1Choice],
      },
      {
        value: "group 2",
        label: "group 2",
        disabled: false,
        choices: [city2Choice, city3Choice],
      },
    ]);
  });

  test("don't use groups", () => {
    const input = [city1, city2, city3];
    expect(convertToChoicesJs({ useGroups: false, cities: input })).toEqual([
      city1Choice,
      city2Choice,
      city3Choice,
    ]);
  });
});
