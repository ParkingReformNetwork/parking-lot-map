import { getCity } from "./model/cityId";
import { determineShareUrl } from "./model/cityUrl";
import type { BaseCityStats, City, CityId } from "./model/types";
import type { ViewStateManager } from "./state/ViewState";

export interface ScorecardValues {
  name: string;
  /** Such as “26%”, which the card shows large. */
  percentage: string;
  /** The rest of the sentence that `percentage` begins. */
  percentageDescription: string;
  isCommunityMaintained: boolean;
  /** HTML, since some entries have a link. */
  listEntries: string[];
}

export type ScorecardFormatter<T extends BaseCityStats> = (
  stats: T,
) => ScorecardValues;

export function formatHeader(args: {
  name: string;
  percentage: number;
  boundaryDescription: string;
}): Pick<ScorecardValues, "name" | "percentage" | "percentageDescription"> {
  return {
    name: args.name,
    percentage: `${args.percentage}%`,
    percentageDescription: `of the ${args.boundaryDescription} is parking, excluding streets`,
  };
}

export function formatCount(count: number): string {
  // The page is in English, whatever the browser's language.
  return count.toLocaleString("en-US");
}

function reloadAtCity(cityId: CityId): void {
  // Going to a URL that differs only after the `#` would not reload the page.
  window.history.replaceState(
    null,
    "",
    determineShareUrl(window.location.href, cityId),
  );
  window.location.reload();
}

/**
 * Say that the current city's parking lots are missing. Otherwise, the empty boundary looks like a city with no parking.
 *
 * `subscribeScorecard` removes the message when the city changes.
 *
 * *Rejected: trying again without a reload, because browsers remember that an `import()` failed. Also, after a deploy
 * the old page may ask for a file that no longer exists.*
 */
export function showLotsError(cityId: CityId): void {
  const container = document.querySelector(".scorecard-lots-error");
  if (!container) return;
  container.innerHTML = `
    <p>We couldn't load the parking lots in this area.</p>
    <button type="button">Reload the map</button>
  `;
  container
    .querySelector("button")
    ?.addEventListener("click", () => reloadAtCity(cityId));
}

export default function subscribeScorecard<T extends BaseCityStats>(
  viewState: ViewStateManager,
  cities: ReadonlyMap<CityId, City<T>>,
  scorecardFormatter: ScorecardFormatter<T>,
): void {
  const container = document.querySelector<HTMLElement>(".scorecard-container");
  const name = document.querySelector(".scorecard-name");
  const percentage = document.querySelector(".scorecard-percentage");
  const percentageDescription = document.querySelector(
    ".scorecard-percentage-description",
  );
  const communityWarning = document.querySelector<HTMLElement>(
    ".community-contribution-warning",
  );
  const lotsError = document.querySelector(".scorecard-lots-error");
  const detailsList = document.querySelector(".scorecard-details-list");
  if (
    !container ||
    !name ||
    !percentage ||
    !percentageDescription ||
    !communityWarning ||
    !lotsError ||
    !detailsList
  )
    return;

  viewState.subscribeToCity("update scorecard", (cityId) => {
    const values = scorecardFormatter(getCity(cities, cityId).stats);
    name.textContent = values.name;
    percentage.textContent = values.percentage;
    percentageDescription.textContent = values.percentageDescription;
    communityWarning.hidden = !values.isCommunityMaintained;
    lotsError.replaceChildren();
    detailsList.innerHTML = values.listEntries
      .map((entry) => `<li>${entry}</li>`)
      .join("");
    container.hidden = false;
  });
}
