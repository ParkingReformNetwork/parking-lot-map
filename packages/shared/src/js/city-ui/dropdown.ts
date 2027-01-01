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
