import {
  type Bar,
  describeComparison,
  formatComparison,
} from "@prn-parking-lots/shared/src/js/comparison.ts";
import {
  formatCount,
  formatHeader,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/scorecard.ts";

import type { CityStats } from "./types.ts";

const BAR_STEP = 5;

/** Counts the districts in each step of 5%, from 0% up to the district with the most parking. */
export function countByPercentage(
  percentage: number,
  allPercentages: readonly number[],
): Bar[] {
  const toStep = (value: number) => Math.floor(value / BAR_STEP);
  const steps = allPercentages.map(toStep);
  return Array.from({ length: Math.max(...steps) + 1 }, (_, step) => ({
    value: steps.filter((other) => other === step).length,
    isCurrent: step === toStep(percentage),
  }));
}

function formatDistrictComparison(
  { name, percentage }: CityStats,
  allDistricts: readonly CityStats[],
): string {
  const otherPercentages = allDistricts
    .filter((other) => other.name !== name)
    .map((other) => other.percentage);
  return formatComparison(
    describeComparison(
      percentage,
      otherPercentages,
      `the other ${otherPercentages.length} districts`,
    ),
    countByPercentage(percentage, [percentage, ...otherPercentages]),
  );
}

function formatFacts({ name, population, transitStation }: CityStats): string {
  // Names are “Town - District”. The population is the whole town's.
  const [town] = name.split(" - ");
  return `
    <div>
      <p>${town} has ${formatCount(population)} residents.</p>
      ${transitStation ? `<p>Transit station: ${transitStation}</p>` : ""}
    </div>`;
}

export default function formatScorecard(
  stats: CityStats,
  allDistricts: readonly CityStats[],
): ScorecardValues {
  return {
    ...formatHeader({
      name: stats.name,
      percentage: stats.percentage,
      boundaryDescription: "district",
    }),
    isCommunityMaintained: false,
    detailsHtml:
      formatDistrictComparison(stats, allDistricts) + formatFacts(stats),
  };
}
