import { expect, test } from "@playwright/test";

import { determineArgs } from "../src/args";

test.describe("determineArgs()", () => {
  for (const pkg of ["primary", "ct"]) {
    test(`returns the args for ${pkg}`, () => {
      expect(determineArgs("my-script", [pkg, "My City"])).toEqual({
        pkg,
        cityName: "My City",
      });
    });
  }

  for (const args of [["ct"], ["ct", "My City", "AZ"]]) {
    test(`errors if there are ${args.length} arguments rather than 2`, () => {
      expect(() => determineArgs("my-script", args)).toThrow(
        /exactly two arguments.*pnpm -F scripts my-script/s,
      );
    });
  }

  test("must be a recognized package", () => {
    expect(() => determineArgs("my-script", ["shared", "My City"])).toThrow(
      "Unrecognized package 'shared'. Must be 'ct' or 'primary'",
    );
  });
});
