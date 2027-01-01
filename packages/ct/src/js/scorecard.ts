import {
  formatCount,
  formatHeader,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/scorecard.ts";

import type { CityStats } from "./types.ts";

export default function formatScorecard(stats: CityStats): ScorecardValues {
  const listEntries = [
    `${formatCount(stats.population)} city residents`,
    stats.transitStation ? `Transit station: ${stats.transitStation}` : null,
    stats.county,
  ].filter((entry) => entry !== null);

  return {
    ...formatHeader({
      name: stats.name,
      percentage: stats.percentage,
      boundaryDescription: "district",
    }),
    isCommunityMaintained: false,
    listEntries,
  };
}
