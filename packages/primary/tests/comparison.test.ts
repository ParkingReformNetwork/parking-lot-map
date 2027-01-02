import { expect, test } from "@playwright/test";

import { findSimilarCities } from "../src/js/comparison.ts";
import type { CityStats } from "../src/js/types.ts";

function createCity(
  name: string,
  urbanizedAreaPopulation: number,
  parkingScore: number | null = 50,
): CityStats {
  return {
    name,
    percentage: 25,
    population: 1000,
    cityType: "core",
    urbanizedAreaPopulation,
    parkingScore,
    reforms: null,
    maintainerEmail: null,
  };
}

test.describe("findSimilarCities", () => {
  // The gaps grow with the size, so the smallest differences in population would be a different 10.
  const scored = Array.from({ length: 14 }, (_, i) =>
    createCity(`City ${i + 1}`, 2 ** i),
  );
  const allCities = [
    createCity("Without a score", 2 ** 7 + 1, null),
    ...[...scored].reverse(),
  ];
  const namesFor = (number: number) =>
    findSimilarCities(scored[number - 1]!, allCities).map(({ name }) => name);
  const cityNames = (numbers: number[]) => numbers.map((n) => `City ${n}`);

  test("the 5 next larger cities and the 5 next smaller, of those with a score", () => {
    expect(namesFor(7)).toEqual(cityNames([2, 3, 4, 5, 6, 8, 9, 10, 11, 12]));
  });

  test("the largest city gets all 10 from below", () => {
    expect(namesFor(14)).toEqual(cityNames([4, 5, 6, 7, 8, 9, 10, 11, 12, 13]));
  });

  test("a city near the smallest gets more from above", () => {
    expect(namesFor(2)).toEqual(cityNames([1, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
  });
});
