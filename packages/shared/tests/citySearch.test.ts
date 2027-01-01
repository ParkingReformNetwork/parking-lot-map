import { expect, test } from "@playwright/test";
import {
  indexCity,
  type SearchableCity,
  searchCities,
} from "../src/js/header/city-picker/citySearch";
import { parseCityId } from "../src/js/model/cityId";

const STATES: Record<string, string> = {
  CA: "California",
  CT: "Connecticut",
  FL: "Florida",
  HI: "Hawaii",
  KY: "Kentucky",
  LA: "Louisiana",
  MO: "Missouri",
  NC: "North Carolina",
  NV: "Nevada",
  NY: "New York",
  TX: "Texas",
};

// The tests name cities rather than give their IDs, so the name is the ID too.
function createCity(
  name: string,
  code: string,
  rest: Partial<SearchableCity> = {},
): SearchableCity {
  return {
    id: parseCityId(name),
    name,
    nicknames: [],
    state: { code, name: STATES[code] },
    ...rest,
  };
}

const US_CITIES = [
  createCity("Albany, NY", "NY"),
  createCity("Austin, TX", "TX"),
  createCity("Baton Rouge, LA", "LA"),
  createCity("Charlotte, NC", "NC"),
  createCity("Fort Worth, TX", "TX"),
  createCity("Honolulu, HI", "HI"),
  createCity("Las Vegas, NV", "NV"),
  createCity("Los Angeles, CA", "CA", { nicknames: ["LA"] }),
  createCity("McAllen, TX", "TX"),
  createCity("New York, NY", "NY", { nicknames: ["NYC"] }),
  createCity("San Jose, CA", "CA"),
  createCity("St. Louis, MO", "MO"),
].map(indexCity);

const CT_CITIES = [
  createCity("Avon - Center", "CT", { county: "Hartford County" }),
  createCity("East Hartford - Center", "CT", { county: "Hartford County" }),
  createCity("Hartford - Downtown", "CT", { county: "Hartford County" }),
  createCity("Mansfield - Storrs", "CT", { county: "Tolland County" }),
  createCity("New Hartford - Center", "CT", { county: "Litchfield County" }),
].map(indexCity);

test.describe("searchCities()", () => {
  const usCases: { rule: string; queries: string[]; expected: string[] }[] = [
    {
      rule: "a state lists its cities",
      queries: ["Texas", "tex", "TX"],
      expected: ["Austin, TX", "Fort Worth, TX", "McAllen, TX"],
    },
    {
      rule: "two letters don't search the names of states, such as North Carolina",
      queries: ["CA"],
      expected: ["Los Angeles, CA", "San Jose, CA"],
    },
    {
      rule: "a city and its state, in any order, and while still typing",
      queries: [
        "Austin, TX",
        "austin tx",
        "TX Austin",
        "Austin, Texas",
        "austin t",
      ],
      expected: ["Austin, TX"],
    },
    {
      rule: "a city comes before the rest of the state it shares a name with",
      queries: ["New York", "New York, NY", "york", "new yrok", "New Yrok, NY"],
      expected: ["New York, NY", "Albany, NY"],
    },
    {
      rule: "a nickname comes first, then the state code, then names that start the same way",
      queries: ["LA", "L.A."],
      expected: ["Los Angeles, CA", "Baton Rouge, LA", "Las Vegas, NV"],
    },
    {
      rule: "a later word of the name",
      queries: ["vegas"],
      expected: ["Las Vegas, NV"],
    },
    {
      rule: "saint and St.",
      queries: [
        "St. Louis",
        "st louis",
        "Saint Louis",
        "sain",
        "St.Louis, MO",
        "saintlouis",
      ],
      expected: ["St. Louis, MO"],
    },
    {
      rule: "fort and Ft.",
      queries: ["Fort Worth", "Ft. Worth", "Ft.Worth", "fortworth tx"],
      expected: ["Fort Worth, TX"],
    },
    { rule: "accents", queries: ["San José"], expected: ["San Jose, CA"] },
    {
      rule: "an ʻokina, however it is typed",
      queries: ["Hawaiʻi", "Hawai'i", "Hawai‘i", "Hawai’i"],
      expected: ["Honolulu, HI"],
    },
    {
      rule: "a missing space",
      queries: ["sanjose", "sanjoes"],
      expected: ["San Jose, CA"],
    },
    {
      rule: "an extra space",
      queries: ["mc allen"],
      expected: ["McAllen, TX"],
    },
    {
      rule: "a letter that is wrong, missing, extra or swapped",
      queries: ["charlatte", "charlote", "charllotte", "chralotte"],
      expected: ["Charlotte, NC"],
    },
    {
      rule: "a typo in an unfinished word",
      queries: ["charlat"],
      expected: ["Charlotte, NC"],
    },
    {
      rule: "two typos only in a long word",
      queries: ["sharlotte", "astun", "aostun", "chorlatte city", "vagos"],
      expected: [],
    },
    {
      rule: "a short word must be right",
      queries: ["Austin, TN", "nyx"],
      expected: [],
    },
    {
      rule: "a city that isn't on the map",
      queries: ["Boise", "Newport", "東京"],
      expected: [],
    },
  ];
  for (const { rule, queries, expected } of usCases) {
    test(rule, () => {
      for (const query of queries) {
        expect(searchCities(US_CITIES, query), query).toEqual(expected);
      }
    });
  }

  test("saint and St. in the middle of a name", () => {
    const cities = [createCity("Port St. Lucie, FL", "FL")].map(indexCity);
    expect(searchCities(cities, "saint lucie")).toEqual(["Port St. Lucie, FL"]);
  });

  test("a name that starts with the search comes before one with it later", () => {
    const cities = [
      createCity("Fort Worth, TX", "TX"),
      createCity("Worthington, KY", "KY"),
    ].map(indexCity);
    expect(searchCities(cities, "worth")).toEqual([
      "Worthington, KY",
      "Fort Worth, TX",
    ]);
  });

  test("two typos in a long word", () => {
    expect(searchCities(US_CITIES, "chorlatte")).toEqual(["Charlotte, NC"]);
    expect(searchCities(US_CITIES, "angilas")).toEqual(["Los Angeles, CA"]);
  });

  test("the fewest typos come first", () => {
    const cities = [
      createCity("Stafford - Center", "CT"),
      createCity("Stamford - Glenbrook", "CT"),
    ].map(indexCity);
    expect(searchCities(cities, "stamfrod")).toEqual([
      "Stamford - Glenbrook",
      "Stafford - Center",
    ]);
  });

  test("a town with a typo comes before others that share its name", () => {
    expect(searchCities(CT_CITIES, "hartfrod")).toEqual([
      "Hartford - Downtown",
      "East Hartford - Center",
      "New Hartford - Center",
    ]);
  });

  test("a district without its town, and without a space", () => {
    const cities = [createCity("Greenwich - Cos Cob", "CT")].map(indexCity);
    for (const query of ["cos cob", "coscob"]) {
      expect(searchCities(cities, query), query).toEqual([
        "Greenwich - Cos Cob",
      ]);
    }
  });

  test("only punctuation lists every city", () => {
    expect(searchCities(CT_CITIES, "-")).toEqual(CT_CITIES.map(({ id }) => id));
  });

  test("a town comes first, without the rest of the county it shares a name with", () => {
    const expected = [
      "Hartford - Downtown",
      "East Hartford - Center",
      "New Hartford - Center",
    ];
    expect(searchCities(CT_CITIES, "Hartford")).toEqual(expected);
    expect(searchCities(CT_CITIES, "Hartford, CT")).toEqual(expected);
  });

  test("a county lists its towns", () => {
    const expected = [
      "Avon - Center",
      "East Hartford - Center",
      "Hartford - Downtown",
    ];
    for (const query of [
      "Hartford County",
      "hartford cou",
      "Hartford County, CT",
      "Hartford County, Connecticut",
      "hartfordcounty",
    ]) {
      expect(searchCities(CT_CITIES, query), query).toEqual(expected);
    }
  });

  test("a county that shares no name with a town needs no more than its name", () => {
    expect(searchCities(CT_CITIES, "Tolland")).toEqual(["Mansfield - Storrs"]);
  });

  test("a county with a typo, where its own town comes first", () => {
    expect(searchCities(CT_CITIES, "Hartfrod County")).toEqual([
      "Hartford - Downtown",
      "Avon - Center",
      "East Hartford - Center",
    ]);
  });
});
