import { iconHtml } from "./icons";
import { getCityEntry } from "./model/cityId";
import { determineShareUrl } from "./model/cityUrl";
import type { BaseCityStats, CityEntryCollection, CityId } from "./model/types";
import type { ViewStateManager } from "./state/ViewState";

export interface ScorecardValues {
  title: string;
  percentageLine: string;
  isCommunityMaintained: boolean;
  /** HTML, since some entries have a link. */
  listEntries: string[];
}

export type ScorecardFormatter<T extends BaseCityStats> = (
  stats: T,
) => ScorecardValues;

export function formatHeader(args: {
  name: string;
  percentage: string;
  boundaryDescription: string;
}): Pick<ScorecardValues, "title" | "percentageLine"> {
  return {
    title: `Parking lots in ${args.name}`,
    percentageLine: `${args.percentage} of the ${args.boundaryDescription} is off-street parking`,
  };
}

export function formatReformLine(
  reformStatus: string,
  url: string | null,
): string {
  let result = `Parking reforms ${reformStatus}`;
  if (url) {
    result += ` (<a class="external-link" title="view parking reform details" href="${url}" target="_blank">details ${iconHtml("arrow-right")}</a>)`;
  }
  return result;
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
  cityEntries: CityEntryCollection<T>,
  scorecardFormatter: ScorecardFormatter<T>,
): void {
  const container = document.querySelector<HTMLElement>(".scorecard-container");
  const title = document.querySelector(".scorecard-title");
  const percentage = document.querySelector(".scorecard-percentage");
  const communityWarning = document.querySelector<HTMLElement>(
    ".community-contribution-warning",
  );
  const lotsError = document.querySelector(".scorecard-lots-error");
  const detailsList = document.querySelector(".scorecard-details-list");
  if (
    !container ||
    !title ||
    !percentage ||
    !communityWarning ||
    !lotsError ||
    !detailsList
  )
    return;

  viewState.subscribeToCity("update scorecard", (cityId) => {
    const values = scorecardFormatter(getCityEntry(cityEntries, cityId).stats);
    title.textContent = values.title;
    percentage.textContent = values.percentageLine;
    communityWarning.hidden = !values.isCommunityMaintained;
    lotsError.replaceChildren();
    detailsList.innerHTML = values.listEntries
      .map((entry) => `<li>${entry}</li>`)
      .join("");
    container.hidden = false;
  });
}
