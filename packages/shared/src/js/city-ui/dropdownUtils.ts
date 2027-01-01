import type {
  Choice as ChoicesJsChoice,
  Group as ChoicesJsGroup,
} from "choices.js";

import type { SearchableCity } from "./citySearch";

export interface DropdownGroupRequest {
  label: string;
  cities: SearchableCity[];
}

export type DropdownRequest =
  | { useGroups: false; value: SearchableCity[] }
  | { useGroups: true; value: DropdownGroupRequest[] };

function createChoice({ id, name }: SearchableCity): ChoicesJsChoice {
  return { value: id, label: name };
}

export function convertToChoicesJs(
  request: DropdownRequest,
): ChoicesJsGroup[] | ChoicesJsChoice[] {
  if (!request.useGroups) {
    return request.value.map(createChoice);
  }
  return request.value
    .filter(({ cities }) => cities.length > 0)
    .map(({ label, cities }) => ({
      label,
      value: label,
      disabled: false,
      choices: cities.map(createChoice),
    }));
}

export function getCities(request: DropdownRequest): SearchableCity[] {
  return request.useGroups
    ? request.value.flatMap(({ cities }) => cities)
    : request.value;
}
