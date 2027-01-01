import fs from "node:fs/promises";
import { expect, test } from "@playwright/test";

import { formatJson, readJson, writeJson } from "../src/json";

test("writeJson() leaves unedited boundaries as they are", async () => {
  const original = await fs.readFile(
    "../primary/data/city-boundaries.geojson",
    "utf8",
  );
  const outputPath = test.info().outputPath("city-boundaries.geojson");
  await writeJson(outputPath, JSON.parse(original));
  // Compare with `===`, since a diff of the whole file is too long to read.
  const isUnchanged = (await fs.readFile(outputPath, "utf8")) === original;
  expect(isUnchanged).toBe(true);
});

test("formatJson() errors if the JSON is broken", async () => {
  await expect(formatJson('{ "id": ')).rejects.toThrow(
    "Biome could not format JSON: ",
  );
});

test("readJson() names the file it could not read", async () => {
  await expect(readJson("tests/data/does-not-exist", "update")).rejects.toThrow(
    /update file path tests\/data\/does-not-exist/,
  );
});
