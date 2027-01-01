import ChoicesJS from "choices.js";
import { parseCityId } from "../model/cityId";
import type { ViewStateManager } from "../state/ViewState";
import { convertToChoicesJs, type DropdownRequest } from "./dropdownUtils";

function createDropdown(dropdownRequest: DropdownRequest): ChoicesJS {
  const dropdown = new ChoicesJS("#city-dropdown", {
    position: "bottom",
    allowHTML: false,
    itemSelectText: "",
    searchEnabled: true,
    searchResultLimit: 6,
    searchFields: ["customProperties.city", "customProperties.context"],
    // Disabling this option allows us to properly handle groups.
    // We already sort entries in the JSON file.
    shouldSort: false,
  });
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
  viewState: ViewStateManager,
): void {
  const dropdown = createDropdown(dropdownRequest);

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
