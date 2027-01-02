import { expect, test } from "@playwright/test";

import { readAnswer } from "../src/overpass";

test.describe("readAnswer()", () => {
  test("returns the elements", () => {
    expect(readAnswer(200, '{"elements": []}')).toEqual({
      kind: "ok",
      elements: [],
    });
  });

  test("is busy when the server refuses for now", () => {
    expect(readAnswer(504, "<html>")).toEqual({
      kind: "busy",
      reason: "status 504",
    });
  });

  test("is busy when the query was cut short, although its status is 200", () => {
    const remark = "runtime error: Query timed out";
    const body = JSON.stringify({ elements: [], remark });
    expect(readAnswer(200, body)).toEqual({ kind: "busy", reason: remark });
  });

  test("is an error when trying again can't help", () => {
    expect(readAnswer(400, "parse error")).toEqual({
      kind: "error",
      reason: "status 400: parse error",
    });
  });
});
