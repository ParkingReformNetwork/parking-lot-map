import type { CityStats } from "./types.ts";

const CITIES_ON_EACH_SIDE = 5;

/**
 * Returns the 10 cities that a city's parking score compares it with: the 5 whose urbanized areas have the next larger
 * populations, and the 5 with the next smaller.
 *
 * The scores are calculated outside this repository, and the methodology says only that the 10 are the closest in
 * population. *Rejected: the 10 smallest differences in population, because the published scores fit them less well. St.
 * Louis would have more parking than most of its 10, with a score of 50.*
 */
export function findSimilarCities(
  city: CityStats,
  allCities: readonly CityStats[],
): CityStats[] {
  const bySize = allCities
    .filter(({ parkingScore }) => parkingScore !== null)
    .sort((a, b) => a.urbanizedAreaPopulation - b.urbanizedAreaPopulation);
  const index = bySize.findIndex(({ name }) => name === city.name);

  const groupSize = CITIES_ON_EACH_SIDE * 2 + 1;
  // The largest cities have fewer than 5 above them, so they get more from below, and the smallest the other way around.
  const start = Math.max(
    0,
    Math.min(index - CITIES_ON_EACH_SIDE, bySize.length - groupSize),
  );
  return bySize
    .slice(start, start + groupSize)
    .filter(({ name }) => name !== city.name);
}

export function describeComparison(
  percentage: number,
  otherPercentages: readonly number[],
): string {
  const total = otherPercentages.length;
  const lower = otherPercentages.filter((other) => other < percentage).length;
  const higher = otherPercentages.filter((other) => other > percentage).length;
  if (lower === higher)
    return `In the middle of ${total} cities of similar size`;

  const count = Math.max(lower, higher);
  const amount = lower > higher ? "More" : "Less";
  return `${amount} parking than ${count === total ? "all" : `${count} of`} ${total} cities of similar size`;
}
