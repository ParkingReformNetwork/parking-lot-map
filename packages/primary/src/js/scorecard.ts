import { iconHtml } from "@prn-parking-lots/shared/src/js/icons.ts";
import {
  formatCount,
  formatHeader,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/scorecard.ts";

import type { CityStats, Reforms } from "./types.ts";

export function formatReformLine({ status, url }: Reforms): string {
  return `Parking reforms ${status} (<a class="external-link" title="view parking reform details" href="${url}" target="_blank">details ${iconHtml("arrow-right")}</a>)`;
}

export default function formatScorecard(stats: CityStats): ScorecardValues {
  const listEntries = [
    stats.parkingScore !== null
      ? `${stats.parkingScore}/100 parking score (lower is better)`
      : null,
    `City type: ${stats.cityType}`,
    `${formatCount(stats.population)} city residents`,
    `${formatCount(stats.urbanizedAreaPopulation)} urbanized area residents`,
    stats.reforms ? formatReformLine(stats.reforms) : null,
    stats.maintainerEmail
      ? `<a href="mailto:${stats.maintainerEmail}">Email data maintainer</a>`
      : null,
  ].filter((entry) => entry !== null);

  return {
    ...formatHeader({
      name: stats.name,
      percentage: stats.percentage,
      boundaryDescription: "central city",
    }),
    isCommunityMaintained: Boolean(stats.maintainerEmail),
    listEntries,
  };
}
