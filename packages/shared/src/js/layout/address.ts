import { determineShareUrl, extractCityIdFromUrl } from "../model/cityId";
import type { CityId } from "../model/types";
import type { ViewStateManager } from "../state/ViewState";

/** Keep the city in the address bar and the city on screen the same, whichever of them changes. */
export default function syncAddressWithCity(
  viewState: ViewStateManager,
  cityIds: CityId[],
): void {
  let isFirstCity = true;
  viewState.subscribeToCity("update address", (cityId) => {
    // Leave the address as the visitor opened it until they change the city.
    if (isFirstCity) {
      isFirstCity = false;
      return;
    }
    // Not `pushState`, because panning changes the city too, so the Back button would step through every city passed.
    window.history.replaceState(
      window.history.state,
      "",
      determineShareUrl(window.location.href, cityId),
    );
  });

  // `replaceState` doesn't fire this, so it is always the visitor: they edited the address, followed a link or went back.
  window.addEventListener("hashchange", () => {
    const cityId = extractCityIdFromUrl(window.location.href);
    if (!cityId || !cityIds.includes(cityId)) return;
    viewState.setValue({ cityId, shouldSnapMap: true });
  });
}
