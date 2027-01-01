import { expect, test } from "@playwright/test";

import { determineArgs } from "../src/args";

test.describe("determineArgs()", () => {
  test("returns the args", () => {
    expect(determineArgs("my-script", ["ct", "My City"])).toEqual({
      pkg: "ct",
      cityName: "My City",
    });
  });

  [["ct"], ["ct", "My City", "--bad"], ["ct", "My City", "AZ"]].forEach(
    (args, index) => {
      test(`${index}) requires exactly 2 arguments`, () => {
        expect(() => determineArgs("my-script", args)).toThrow(
          /exactly two arguments/,
        );
      });
    },
  );

  test("must be a recognized package", () => {
    expect(() => determineArgs("my-script", ["shared", "My City"])).toThrow(
      /Unrecognized package/,
    );
  });
});
