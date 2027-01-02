import { expect, test } from "@playwright/test";

import { describeComparison, findSimilarCities } from "../src/js/comparison.ts";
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

test.describe("describeComparison", () => {
  const others = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

  for (const { percentage, expected } of [
    {
      percentage: 17.5,
      expected: "More parking than 8 of 10 cities of similar size",
    },
    {
      percentage: 13.5,
      expected: "Less parking than 6 of 10 cities of similar size",
    },
    {
      percentage: 20,
      expected: "More parking than all 10 cities of similar size",
    },
    {
      percentage: 0.4,
      expected: "Less parking than all 10 cities of similar size",
    },
    {
      percentage: 14.5,
      expected: "In the middle of 10 cities of similar size",
    },
  ]) {
    test(`${percentage}%: ${expected}`, () => {
      expect(describeComparison(percentage, others)).toBe(expected);
    });
  }

  test("doesn't count a city with the same percentage", () => {
    expect(describeComparison(18, others)).toBe(
      "More parking than 8 of 10 cities of similar size",
    );
  });
});
