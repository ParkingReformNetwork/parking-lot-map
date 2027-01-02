import {
  describeComparison,
  formatComparison,
} from "@prn-parking-lots/shared/src/js/comparison.ts";
import {
  formatCount,
  formatHeader,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/scorecard.ts";

import { findSimilarCities } from "./comparison.ts";
import type { CityStats, Reforms } from "./types.ts";

function formatCityComparison(
  stats: CityStats,
  allCities: readonly CityStats[],
): string {
  const otherPercentages = findSimilarCities(stats, allCities).map(
    ({ percentage }) => percentage,
  );
  const bars = [
    { value: stats.percentage, isCurrent: true },
    ...otherPercentages.map((value) => ({ value, isCurrent: false })),
  ].sort((a, b) => a.value - b.value);
  return formatComparison(
    describeComparison(
      stats.percentage,
      otherPercentages,
      `${otherPercentages.length} cities of similar size`,
    ),
    bars,
  );
}

export function explainMissingScore(cityType: string): string {
  return cityType === "core"
    ? "No parking score: we have mapped too few cities of this size to compare."
    : "No parking score: we compare only cities at the center of their region.";
}

function formatFigure(count: number, caption: string): string {
  return `<p><span class="scorecard-figure">${formatCount(count)}</span> ${caption}</p>`;
}

function formatReforms({ status, url }: Reforms): string {
  return `<p><a class="external-link" href="${url}" target="_blank">Parking reforms ${status}</a></p>`;
}

function formatScoreAndReforms({
  parkingScore,
  reforms,
}: CityStats): string | null {
  if (parkingScore === null && !reforms) return null;
  return `
    <div class="scorecard-score-and-reforms">
      ${parkingScore === null ? "" : `<p>Parking score: ${parkingScore} of 100</p>`}
      ${reforms ? formatReforms(reforms) : ""}
    </div>`;
}

function formatDetails(
  stats: CityStats,
  allCities: readonly CityStats[],
): string {
  return [
    stats.parkingScore === null
      ? `<p class="scorecard-note">${explainMissingScore(stats.cityType)}</p>`
      : formatCityComparison(stats, allCities),
    `<div class="scorecard-figures">
      ${formatFigure(stats.population, "city residents")}
      ${formatFigure(stats.urbanizedAreaPopulation, "urbanized area residents")}
    </div>`,
    formatScoreAndReforms(stats),
    stats.maintainerEmail
      ? `<p class="scorecard-note">A community member maintains this data, not the Parking Reform Network. <a href="mailto:${stats.maintainerEmail}">Email them about a mistake</a>.</p>`
      : null,
  ]
    .filter((part) => part !== null)
    .join("");
}

export default function formatScorecard(
  stats: CityStats,
  allCities: readonly CityStats[],
): ScorecardValues {
  return {
    ...formatHeader({
      name: stats.name,
      percentage: stats.percentage,
      boundaryDescription: "central city",
    }),
    isCommunityMaintained: Boolean(stats.maintainerEmail),
    detailsHtml: formatDetails(stats, allCities),
  };
}
