import { expect, test } from "@playwright/test";

import { parseCityId } from "../src/js/model/cityId";
import {
  determineShareUrl,
  extractCityIdFromUrl,
} from "../src/js/model/cityUrl";

test.describe("extractCityIdFromUrl()", () => {
  test("returns null when no relevant # fragment", () => {
    expect(extractCityIdFromUrl("")).toBeNull();
    expect(extractCityIdFromUrl("https://parking.org")).toBeNull();
    expect(extractCityIdFromUrl("https://parking.org#shoup")).toBeNull();
    expect(extractCityIdFromUrl("https://parking.org#city")).toBeNull();
    expect(extractCityIdFromUrl("https://parking.org#city=")).toBeNull();
    expect(
      extractCityIdFromUrl("https://parking.org#parking-reform-map"),
    ).toBeNull();
  });

  test("extracts the city id", () => {
    expect(extractCityIdFromUrl("https://parking.org#city=my-city")).toEqual(
      "my-city",
    );
    expect(
      extractCityIdFromUrl("https://parking.org#parking-reform-map=MY-CITY"),
    ).toEqual("my-city");
    expect(extractCityIdFromUrl("https://parking.org#city=st.-louis")).toEqual(
      "st-louis",
    );
  });
});

test.describe("determineShareUrl()", () => {
  test("adds #city= if not yet present", () => {
    expect(
      determineShareUrl("https://parking.org", parseCityId("tempe-az")),
    ).toEqual("https://parking.org#city=tempe-az");
    expect(
      determineShareUrl(
        "https://parking.org",
        parseCityId("saint-shoup-village-az"),
      ),
    ).toEqual("https://parking.org#city=saint-shoup-village-az");
  });

  test("replaces any existing # in the URL", () => {
    // We may want to make this more intelligent to preserve existing hashes. But we currently
    // don't have any use for hashes other than pre-defining the city. So this is simpler.
    expect(
      determineShareUrl(
        "https://parking.org#already-hash",
        parseCityId("tempe-az"),
      ),
    ).toEqual("https://parking.org#city=tempe-az");
    expect(
      determineShareUrl(
        "https://parking.org#city=another-city-ny",
        parseCityId("tempe-az"),
      ),
    ).toEqual("https://parking.org#city=tempe-az");
  });
});
