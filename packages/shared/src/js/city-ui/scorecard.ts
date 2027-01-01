import { iconHtml } from "../layout/icons";
import { determineShareUrl, getCityEntry } from "../model/cityId";
import type {
  BaseCityStats,
  CityEntryCollection,
  CityId,
} from "../model/types";
import type { ViewStateManager } from "../state/ViewState";

export interface ScorecardValues {
  header: string;
  listEntries: string[];
}

export type ScorecardFormatter<T extends BaseCityStats> = (
  stats: T,
) => ScorecardValues;

function generateScorecard(values: ScorecardValues): string {
  const accordion = `<details class="scorecard-accordion">
      <summary class="scorecard-accordion-toggle">
        <span id="scorecard-accordion-title" class="scorecard-accordion-title">Additional details</span>
        <div class="scorecard-accordion-icon-container" aria-hidden="true">
          <svg class="chevron-down-icon" title="expand additional details"><use href="#icon-chevron-down"></use></svg>
          <svg class="chevron-up-icon" title="collapse additional details"><use href="#icon-chevron-up"></use></svg>
        </div>
      </summary>
      <section
        class="scorecard-accordion-content"
        aria-describedby="scorecard-accordion-title"
      >
        <ul>
        ${values.listEntries.map((e) => `<li>${e}</li>`).join("\n")}
        </ul>
      </section>
    </details>
  `;
  const lotsError = `<div class="scorecard-lots-error" role="alert"></div>`;
  return values.header + lotsError + accordion;
}

export function formatHeader(args: {
  name: string;
  percentage: string;
  boundaryDescription: string;
}): string {
  return `
    <h1 class="scorecard-title">Parking lots in ${args.name}</h1>
    <p>${args.percentage} of the ${args.boundaryDescription} is off-street parking</p>
    `;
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
 * The message goes away with the city, since the score card is drawn again.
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
  viewState.subscribeToCity("generate scorecard", (cityId) => {
    const scorecardContainer = document.querySelector(".scorecard-container");
    if (!scorecardContainer) return;
    scorecardContainer.innerHTML = generateScorecard(
      scorecardFormatter(getCityEntry(cityEntries, cityId).stats),
    );
  });
}
