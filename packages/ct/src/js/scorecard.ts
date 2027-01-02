import {
  formatCount,
  formatHeader,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/scorecard.ts";

import type { CityStats } from "./types.ts";

export default function formatScorecard(stats: CityStats): ScorecardValues {
  const facts = [
    `${formatCount(stats.population)} city residents`,
    stats.transitStation ? `Transit station: ${stats.transitStation}` : null,
    stats.county,
  ].filter((fact) => fact !== null);

  return {
    ...formatHeader({
      name: stats.name,
      percentage: stats.percentage,
      boundaryDescription: "district",
    }),
    isCommunityMaintained: false,
    detailsHtml: `<ul>${facts.map((fact) => `<li>${fact}</li>`).join("")}</ul>`,
  };
}
