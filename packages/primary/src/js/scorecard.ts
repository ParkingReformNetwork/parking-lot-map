import {
  formatCount,
  formatHeader,
  type ScorecardValues,
} from "@prn-parking-lots/shared/src/js/scorecard.ts";

import { describeComparison, findSimilarCities } from "./comparison.ts";
import type { CityStats, Reforms } from "./types.ts";

function formatBars(
  percentage: number,
  otherPercentages: readonly number[],
): string {
  const bars = [
    { value: percentage, className: "scorecard-bar scorecard-bar-current" },
    ...otherPercentages.map((value) => ({ value, className: "scorecard-bar" })),
  ].sort((a, b) => a.value - b.value);
  const highest = Math.max(...bars.map(({ value }) => value));

  // Hidden from screen readers, since the sentence above the bars says the same.
  return `
    <div aria-hidden="true">
      <div class="scorecard-bars">
        ${bars
          .map(
            ({ value, className }) =>
              `<div class="${className}" style="height: ${(value / highest) * 100}%"></div>`,
          )
          .join("")}
      </div>
      <div class="scorecard-bars-ends">
        <span>Less parking</span>
        <span>More parking</span>
      </div>
    </div>`;
}

function formatComparison(
  stats: CityStats,
  allCities: readonly CityStats[],
): string {
  const otherPercentages = findSimilarCities(stats, allCities).map(
    ({ percentage }) => percentage,
  );
  return `
    <div>
      <p class="scorecard-comparison">${describeComparison(stats.percentage, otherPercentages)}</p>
      ${formatBars(stats.percentage, otherPercentages)}
    </div>`;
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
      : formatComparison(stats, allCities),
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
