import type {
  Choice as ChoicesJsChoice,
  Group as ChoicesJsGroup,
} from "choices.js";

import type { SearchableCity } from "./citySearch";

export interface CityPickerGroup {
  label: string;
  cities: SearchableCity[];
}

export type CityPickerContents =
  | { useGroups: false; cities: SearchableCity[] }
  | { useGroups: true; groups: CityPickerGroup[] };

function createChoice({ id, name }: SearchableCity): ChoicesJsChoice {
  return { value: id, label: name };
}

export function convertToChoicesJs(
  contents: CityPickerContents,
): ChoicesJsGroup[] | ChoicesJsChoice[] {
  if (!contents.useGroups) {
    return contents.cities.map(createChoice);
  }
  return contents.groups
    .filter(({ cities }) => cities.length > 0)
    .map(({ label, cities }) => ({
      label,
      value: label,
      disabled: false,
      choices: cities.map(createChoice),
    }));
}

export function getCities(contents: CityPickerContents): SearchableCity[] {
  return contents.useGroups
    ? contents.groups.flatMap(({ cities }) => cities)
    : contents.cities;
}
