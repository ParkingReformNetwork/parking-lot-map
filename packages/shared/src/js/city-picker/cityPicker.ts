// This build leaves out the fuzzy search of Choices.js, since `citySearch.ts` replaces it.
import ChoicesJS from "choices.js/search-prefix";
import { parseCityId } from "../model/cityId";
import type { ViewStateManager } from "../state/ViewState";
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

/** Choices.js expects its own box, with the chosen city, to open the list. We hide that box, and use a button instead. */
function initOpenAndClose(
  cityPicker: ChoicesJS,
  {
    container,
    openButton,
    closeButton,
  }: { container: Element; openButton: HTMLElement; closeButton: Element },
): void {
  openButton.addEventListener("click", (event) => {
    // Choices.js closes the list on any click outside it, which includes this one and those on `closeButton`.
    event.stopPropagation();
    cityPicker.showDropdown();
  });
  // Otherwise, the search box loses focus as soon as the mouse is down. That closes the list, and the click then lands on
  // whatever was behind it.
  closeButton.addEventListener("mousedown", (event) => event.preventDefault());

  cityPicker.passedElement.element.addEventListener("hideDropdown", () => {
    // Unless the visitor closed the list by going to something else.
    if (container.contains(document.activeElement)) openButton.focus();
  });
}

/**
 * Let the mouse highlight a city only when it moves.
 *
 * The list opens under the mouse, which just clicked “Change city”, and a search puts other cities there. Browsers then
 * send `mouseover` for a mouse that is still, and Safari `mousemove` too. Choices.js would highlight that city, and Enter
 * would choose it rather than the best match.
 */
function highlightOnlyOnMouseMove(
  cityPicker: ChoicesJS,
  container: Element,
): void {
  container.addEventListener("mouseover", (e) => e.stopPropagation(), {
    capture: true,
  });

  let lastPosition = "";
  // On the whole page, to know where the mouse was when the list opened.
  document.addEventListener("mousemove", ({ clientX, clientY, target }) => {
    const position = `${clientX},${clientY}`;
    if (position === lastPosition) return;
    lastPosition = position;

    const city = (target as Element).closest<HTMLElement>(
      ".choices__item--choice:not(.is-highlighted)",
    );
    if (city) cityPicker._highlightChoice(city);
  });
}

export default function initCityPicker(
  contents: CityPickerContents,
  text: CityPickerText,
  viewState: ViewStateManager,
): void {
  const container = document.querySelector(".city-picker");
  const openButton = document.querySelector<HTMLElement>(".change-city-button");
  const closeButton = document.querySelector(".city-picker-close-button");
  if (!container || !openButton || !closeButton) return;

  const cityPicker = createCityPicker(contents, text);
  initOpenAndClose(cityPicker, { container, openButton, closeButton });
  highlightOnlyOnMouseMove(cityPicker, container);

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
