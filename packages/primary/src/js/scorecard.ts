import {
  formatHeader,
  formatReformLine,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/city-ui/scorecard.ts";

import type { CityStats } from "./types.ts";

export default function formatScorecard(stats: CityStats): ScorecardValues {
  const listEntries = [
    stats.parkingScore
      ? `${stats.parkingScore}/100 parking score (lower is better)`
      : null,
    `City type: ${stats.cityType}`,
    `${stats.population} city residents`,
    `${stats.urbanizedAreaPopulation} urbanized area residents`,
    stats.reforms ? formatReformLine(stats.reforms, stats.url) : null,
    stats.contribution
      ? `<a href="mailto:${stats.contribution}">Email data maintainer</a>`
      : null,
  ].filter((entry) => entry !== null);

  return {
    ...formatHeader({
      name: stats.name,
      percentage: stats.percentage,
      boundaryDescription: "central city",
    }),
    isCommunityMaintained: Boolean(stats.contribution),
    listEntries,
  };
}
