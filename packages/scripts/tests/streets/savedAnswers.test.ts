import fs from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { askOnce } from "../../src/streets/savedAnswers";

test.describe("askOnce()", () => {
  const fail = (): Promise<string[]> => Promise.reject(new Error("busy"));

  test("asks again only for another query", async () => {
    const folder = test.info().outputPath("answers");
    await askOnce(folder, "Newark", async () => ["river"]);
    expect(await askOnce(folder, "Newark", fail)).toEqual(["river"]);
    await expect(askOnce(folder, "Chicago", fail)).rejects.toThrow("busy");
  });

  test("saves nothing when asking fails", async () => {
    const folder = test.info().outputPath("answers");
    await expect(askOnce(folder, "Newark", fail)).rejects.toThrow("busy");
    expect(await askOnce(folder, "Newark", async () => ["river"])).toEqual([
      "river",
    ]);
    expect(await fs.readdir(folder)).toHaveLength(1);
  });
});
