import { expect, test } from "@playwright/test";

import { parseCityId } from "../src/js/model/cityId.ts";
import type { CityId } from "../src/js/model/types.ts";
import { initViewState } from "../src/js/state/ViewState.ts";

const ATLANTA = parseCityId("atlanta-ga");
const TUCSON = parseCityId("tucson-az");

test.describe("initViewState()", () => {
  for (const { rule, cityIdFromUrl, expected } of [
    {
      rule: "starts at the URL's city",
      cityIdFromUrl: TUCSON,
      expected: TUCSON,
    },
    {
      rule: "starts at the default city if the URL has none",
      cityIdFromUrl: null,
      expected: ATLANTA,
    },
    {
      rule: "starts at the default city if the URL's isn't on the map",
      cityIdFromUrl: parseCityId("bad-city"),
      expected: ATLANTA,
    },
  ]) {
    test(rule, () => {
      const viewState = initViewState(
        [ATLANTA, TUCSON],
        cityIdFromUrl,
        ATLANTA,
      );
      expect(viewState.getValue()).toEqual({
        cityId: expected,
        shouldSnapMap: true,
      });
    });
  }
});

test("subscribeToCity() skips a change that keeps the city", () => {
  const received: CityId[] = [];
  const viewState = initViewState([ATLANTA, TUCSON], null, ATLANTA);
  viewState.subscribeToCity("test", (cityId) => received.push(cityId));

  viewState.initialize();
  viewState.setValue({ cityId: ATLANTA, shouldSnapMap: false });
  viewState.setValue({ cityId: TUCSON, shouldSnapMap: false });
  viewState.setValue({ cityId: ATLANTA, shouldSnapMap: false });

  expect(received).toEqual([ATLANTA, TUCSON, ATLANTA]);
});
