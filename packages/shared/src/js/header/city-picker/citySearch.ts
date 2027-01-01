// The search of the city picker: names and states first, then counties, and typos only when nothing else matches.
//
// *Rejected: Fuse.js, which Choices.js includes. Strict enough that "CA" doesn't find Chicago, it misses "pheonix", and it
// can't match "Austin Texas" when the city and the state are separate fields.*

import type { CityId } from "../../model/types";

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
  /**
   * The city, its district and its nicknames, each without spaces, so that "newyork" and "mc allen" match. Those with a
   * word that has two spellings are here in both.
   */
  names: string[];
  words: string[];
  stateCode: string;
  stateWords: string[];
  countyWords: string[];
}

const OTHER_SPELLING: Record<string, string> = {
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

function respell(words: string[]): string[] {
  return words.map((word) => OTHER_SPELLING[word] ?? word);
}

export function indexCity(city: SearchableCity): IndexedCity {
  const [nameWithoutState] = city.name.split(", ");
  const names = [...nameWithoutState.split(" - "), ...city.nicknames]
    .map(toWords)
    .flatMap((words) => [words.join(""), respell(words).join("")]);
  const words = [city.name, ...city.nicknames, city.state.code].flatMap(
    toWords,
  );
  const countyWords = toWords(city.county ?? "");
  return {
    id: city.id,
    names,
    words: [...words, ...respell(words)],
    stateCode: toWords(city.state.code).join(""),
    stateWords: toWords(city.state.name),
    countyWords: [...countyWords, countyWords.join("")],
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
  const startsName = city.names.some((name) => name.startsWith(typed));
  // With the names, for "newyork ny".
  const cityWords = [...city.words, ...city.names];
  const isCity = hasEveryWord(cityWords, typedWords);
  const isState =
    // Otherwise, "CA" would find the Carolinas.
    typed.length > 2 &&
    hasEveryWord([...cityWords, ...city.stateWords], typedWords);
  if (!startsName && !isCity && !isState) return Infinity;

  // More than the name may be typed, as in "New York, NY".
  if (city.names.some((name) => typed.startsWith(name))) return 0;
  if (typed === city.stateCode) return 1;
  if (startsName) return 2;
  return isCity ? 3 : 4;
}

function hasEveryWord(words: string[], typedWords: string[]): boolean {
  return typedWords.every((typed) =>
    words.some((word) => word.startsWith(typed)),
  );
}

/** The typos in the closest of `words`, or `Infinity` if each has more than `max`. */
function fewestTypos(typed: string, words: string[], max: number): number {
  const typos = words
    // The first letter is rarely wrong, and checking it keeps a city that we don't have from finding another one.
    .filter((word) => word[0] === typed[0])
    .map((word) => countTypos(typed, word));
  const fewest = Math.min(...typos);
  return fewest <= max ? fewest : Infinity;
}

function rankByTypos(
  city: IndexedCity,
  typedWords: string[],
  searchedWords: string[],
): Rank {
  const typos = typedWords
    .map((typed) => {
      const max = maxTypos(typed);
      return Math.min(
        fewestTypos(typed, searchedWords, max),
        // For "sanfransisco". With two typos, "Newport" would find New York.
        fewestTypos(typed, city.names, Math.min(max, 1)),
      );
    })
    .reduce((total, count) => total + count, 0);
  const [firstWord] = typedWords;
  const startsName =
    fewestTypos(firstWord, city.names, maxTypos(firstWord)) !== Infinity;
  // Otherwise, "washinton" would find Seattle before Washington, DC.
  return startsName ? typos : typos + 0.5;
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
  // Without the words of the name, since New Hartford isn't in Hartford County.
  const getCountyWords = (city: IndexedCity) => [
    ...city.countyWords,
    ...city.stateWords,
    city.stateCode,
  ];

  const searches: ((city: IndexedCity) => Rank)[] = [
    (city) => rankByWords(city, typedWords),
    (city) => (hasEveryWord(getCountyWords(city), typedWords) ? 0 : Infinity),
    (city) =>
      rankByTypos(city, typedWords, [...city.words, ...city.stateWords]),
    (city) => rankByTypos(city, typedWords, getCountyWords(city)),
  ];
  for (const rank of searches) {
    const matches = findMatches(cities, rank);
    if (matches.length > 0) return matches;
  }
  return [];
}
