// The search of the city picker: whole words first, then counties, and typos only when nothing else matches.
//
// *Rejected: Fuse.js, which Choices.js includes. Strict enough that "CA" doesn't find Chicago, it misses "pheonix", and it
// can't match "Austin Texas" when the city and the state are separate fields.*

import type { CityId } from "../model/types";

export interface SearchableCity {
  id: CityId;
  name: string;
  /** Each counts as much as the name, e.g. "NYC". */
  nicknames: string[];
  state: { code: string; name: string };
  /**
   * E.g. "Hartford County". Searched only when no name matches, since most of Connecticut's counties share a name with
   * a town.
   */
  county?: string;
}

export interface IndexedCity {
  id: CityId;
  /** The city and its nicknames without spaces, so that "newyork" and "mc allen" match. */
  names: string[];
  words: string[];
  stateCode: string;
  stateWords: string[];
  county: string;
}

const SAME_WORD: Record<string, string> = {
  st: "saint",
  saint: "st",
  ft: "fort",
  fort: "ft",
};

function toWords(text: string): string[] {
  return (
    text
      .normalize("NFD")
      // Accents, and what people leave out of "St. Louis" or "Hawaiʻi".
      .replace(/[\p{M}.'‘’ʻ]/gu, "")
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word !== "")
  );
}

function withoutSpaces(text: string): string {
  return toWords(text).join("");
}

export function indexCity(city: SearchableCity): IndexedCity {
  const [cityName] = city.name.split(/,\s|\s-\s/);
  const words = [city.name, ...city.nicknames, city.state.code].flatMap(
    toWords,
  );
  return {
    id: city.id,
    names: [cityName, ...city.nicknames].map(withoutSpaces),
    words: [...words, ...words.flatMap((word) => SAME_WORD[word] ?? [])],
    stateCode: withoutSpaces(city.state.code),
    stateWords: toWords(city.state.name),
    county: withoutSpaces(city.county ?? ""),
  };
}

/**
 * How many typos turn `typed` into the start of `word`. A typo is a letter that is wrong, missing, extra, or swapped with
 * the next one.
 *
 * This is the "optimal string alignment" distance. `distances[i][j]` compares the first `i` letters of `typed` with the
 * first `j` of `word`.
 */
function countTypos(typed: string, word: string): number {
  const distances = [Array.from({ length: word.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= typed.length; i++) {
    distances.push([i]);
    for (let j = 1; j <= word.length; j++) {
      const isSame = typed[i - 1] === word[j - 1];
      const isSwapped =
        i > 1 &&
        j > 1 &&
        typed[i - 1] === word[j - 2] &&
        typed[i - 2] === word[j - 1];
      distances[i][j] = Math.min(
        distances[i - 1][j] + 1,
        distances[i][j - 1] + 1,
        distances[i - 1][j - 1] + (isSame ? 0 : 1),
        isSwapped ? distances[i - 2][j - 2] + 1 : Infinity,
      );
    }
  }
  return Math.min(...distances[typed.length]);
}

function maxTypos(typed: string): number {
  if (typed.length < 4) return 0;
  return typed.length < 7 ? 1 : 2;
}

/** Lower is a better match, and `Infinity` is none. */
type Rank = number;

function rankByWords(city: IndexedCity, typedWords: string[]): Rank {
  const typed = typedWords.join("");
  // Otherwise, "CA" would find the Carolinas.
  const cityWords =
    typed.length < 3 ? city.words : [...city.words, ...city.stateWords];
  const hasEveryWord = typedWords.every((typedWord) =>
    cityWords.some((word) => word.startsWith(typedWord)),
  );
  const startsName = city.names.some((name) => name.startsWith(typed));
  if (!hasEveryWord && !startsName) return Infinity;

  // More than the name may be typed, as in "New York, NY".
  if (city.names.some((name) => typed.startsWith(name))) return 0;
  if (typed === city.stateCode) return 1;
  return startsName ? 2 : 3;
}

function rankByTypos(city: IndexedCity, typedWords: string[]): Rank {
  const cityWords = [...city.words, ...city.stateWords];
  return typedWords
    .map((typed) => {
      const typos = cityWords
        // The first letter is rarely wrong, and checking it keeps a city that we don't have from finding another one.
        .filter((word) => word[0] === typed[0])
        .map((word) => countTypos(typed, word));
      const fewest = Math.min(...typos);
      return fewest <= maxTypos(typed) ? fewest : Infinity;
    })
    .reduce((total, typos) => total + typos, 0);
}

function findMatches(
  cities: IndexedCity[],
  rank: (city: IndexedCity) => Rank,
): CityId[] {
  return cities
    .map((city) => ({ id: city.id, rank: rank(city) }))
    .filter((match) => match.rank !== Infinity)
    .sort((a, b) => a.rank - b.rank)
    .map(({ id }) => id);
}

/** Every city that matches, with the best match first. Equal matches keep the order of `cities`. */
export function searchCities(cities: IndexedCity[], query: string): CityId[] {
  const typedWords = toWords(query);

  const byWords = findMatches(cities, (city) => rankByWords(city, typedWords));
  if (byWords.length > 0) return byWords;

  const byCounty = findMatches(cities, ({ county }) =>
    county.startsWith(typedWords.join("")) ? 0 : Infinity,
  );
  if (byCounty.length > 0) return byCounty;

  return findMatches(cities, (city) => rankByTypos(city, typedWords));
}
