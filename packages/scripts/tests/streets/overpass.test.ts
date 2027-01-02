import { expect, test } from "@playwright/test";

import { parseAnswer } from "../../src/streets/overpass";

test.describe("parseAnswer()", () => {
  test("returns the elements", () => {
    expect(parseAnswer(200, '{"elements": []}')).toEqual({
      kind: "ok",
      elements: [],
    });
  });

  test("is busy when the server refuses for now", () => {
    expect(parseAnswer(504, "<html>")).toEqual({
      kind: "busy",
      reason: "status 504",
    });
  });

  test("is busy when the query was cut short, although its status is 200", () => {
    const remark = "runtime error: Query timed out";
    const body = JSON.stringify({ elements: [], remark });
    expect(parseAnswer(200, body)).toEqual({ kind: "busy", reason: remark });
  });

  test("is an error when trying again can't help", () => {
    expect(parseAnswer(400, "parse error")).toEqual({
      kind: "error",
      reason: "status 400: parse error",
    });
  });
});
