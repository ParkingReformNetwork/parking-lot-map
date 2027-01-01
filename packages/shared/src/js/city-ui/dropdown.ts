// This build leaves out the fuzzy search of Choices.js, since `citySearch.ts` replaces it.
import ChoicesJS from "choices.js/search-prefix";
import { parseCityId } from "../model/cityId";
import type { ViewStateManager } from "../state/ViewState";
import { indexCity, type SearchableCity, searchCities } from "./citySearch";
import {
  convertToChoicesJs,
  type DropdownRequest,
  getCities,
} from "./dropdownUtils";

export interface DropdownText {
  /** Also what a screen reader calls the search box. */
  searchPlaceholder: string;
  noMatches: string;
}

type Searcher = ChoicesJS["_searcher"];

function createSearcher(cities: SearchableCity[]): Searcher {
  // By name, since the headings that explain the order of the full list are hidden during a search.
  const indexedCities = [...cities]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(indexCity);
  let choices: Parameters<Searcher["index"]>[0] = [];
  return {
    index: (data) => {
      choices = data;
    },
    reset: () => {
      choices = [];
    },
    isEmptyIndex: () => choices.length === 0,
    search: (query) =>
      searchCities(indexedCities, query).map((cityId, i) => ({
        item: choices.find(({ value }) => value === cityId)!,
        score: i,
        rank: i + 1,
      })),
  };
}

function createDropdown(
  dropdownRequest: DropdownRequest,
  text: DropdownText,
): ChoicesJS {
  const dropdown = new ChoicesJS("#city-dropdown", {
    position: "bottom",
    allowHTML: false,
    itemSelectText: "",
    searchEnabled: true,
    searchResultLimit: -1,
    searchPlaceholderValue: text.searchPlaceholder,
    noResultsText: text.noMatches,
    // Disabling this option allows us to properly handle groups.
    // We already sort entries in the JSON file.
    shouldSort: false,
  });
  dropdown._searcher = createSearcher(getCities(dropdownRequest));
  // So that a phone doesn't replace the name of a town as it is typed.
  dropdown.input.element.setAttribute("autocorrect", "off");
  void dropdown.setChoices(convertToChoicesJs(dropdownRequest));

  // Choices.js keeps the search after some ways of closing, and highlights the current city only when it redraws the list.
  const { element } = dropdown.passedElement;
  element.addEventListener("hideDropdown", () => dropdown.clearInput());
  element.addEventListener("showDropdown", () => {
    const currentCity =
      dropdown.choiceList.element.querySelector<HTMLElement>(".is-selected");
    if (currentCity) dropdown._highlightChoice(currentCity);
  });
  return dropdown;
}

export default function initDropdown(
  dropdownRequest: DropdownRequest,
  text: DropdownText,
  viewState: ViewStateManager,
): void {
  const dropdown = createDropdown(dropdownRequest, text);

  viewState.subscribeToCity("set dropdown to city", (cityId) =>
    dropdown.setChoiceByValue(cityId),
  );

  // Bind user changes in the dropdown to update the view state.
  // Note that `change` only triggers for user-driven changes, not programmatic updates.
  const selectElement = dropdown.passedElement.element as HTMLSelectElement;
  selectElement.addEventListener("change", () => {
    viewState.setValue({
      cityId: parseCityId(selectElement.value),
      shouldSnapMap: true,
    });
  });
}
