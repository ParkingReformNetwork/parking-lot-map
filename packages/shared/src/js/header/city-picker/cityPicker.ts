// This build leaves out the fuzzy search of Choices.js, since `citySearch.ts` replaces it.
import ChoicesJS from "choices.js/search-prefix";
import { parseCityId } from "../../model/cityId";
import type { ViewStateManager } from "../../state/ViewState";
import {
  type CityPickerContents,
  convertToChoicesJs,
  getCities,
} from "./cityPickerContents";
import { indexCity, type SearchableCity, searchCities } from "./citySearch";

export interface CityPickerText {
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

function createCityPicker(
  contents: CityPickerContents,
  text: CityPickerText,
): ChoicesJS {
  const cityPicker = new ChoicesJS("#city-picker", {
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
  cityPicker._searcher = createSearcher(getCities(contents));
  // So that a phone doesn't replace the name of a town as it is typed.
  cityPicker.input.element.setAttribute("autocorrect", "off");
  void cityPicker.setChoices(convertToChoicesJs(contents));

  // Choices.js keeps the search after some ways of closing, and highlights the current city only when it redraws the list.
  const { element } = cityPicker.passedElement;
  element.addEventListener("hideDropdown", () => cityPicker.clearInput());
  element.addEventListener("showDropdown", () => {
    const currentCity =
      cityPicker.choiceList.element.querySelector<HTMLElement>(".is-selected");
    if (currentCity) cityPicker._highlightChoice(currentCity);
  });
  return cityPicker;
}

export default function initCityPicker(
  contents: CityPickerContents,
  text: CityPickerText,
  viewState: ViewStateManager,
): void {
  const cityPicker = createCityPicker(contents, text);

  viewState.subscribeToCity("set city picker to city", (cityId) =>
    cityPicker.setChoiceByValue(cityId),
  );

  // Bind user changes in the city picker to update the view state.
  // Note that `change` only triggers for user-driven changes, not programmatic updates.
  const selectElement = cityPicker.passedElement.element as HTMLSelectElement;
  selectElement.addEventListener("change", () => {
    viewState.setValue({
      cityId: parseCityId(selectElement.value),
      shouldSnapMap: true,
    });
  });
}
