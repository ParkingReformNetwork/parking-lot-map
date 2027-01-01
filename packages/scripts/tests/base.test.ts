import fs from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { parseCityId } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { Feature, FeatureCollection, Polygon } from "geojson";

import {
  createNewCityId,
  determineArgs,
  findCityId,
  updateCoordinates,
  updateParkingLots,
} from "../src/base";

test.describe("determineArgs()", () => {
  test("returns the args", () => {
    expect(determineArgs("my-script", ["ct", "My City"])).toEqual({
      pkg: "ct",
      cityName: "My City",
    });
  });

  [["ct"], ["ct", "My City", "--bad"], ["ct", "My City", "AZ"]].forEach(
    (args, index) => {
      test(`${index}) requires exactly 1 argument`, () => {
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

// The ID differs from the one that the name would give, `mc-shoup-tx`.
const STATS = { [parseCityId("mcshoup-tx")]: { name: "McShoup, TX" } };

test.describe("findCityId()", () => {
  test("takes the ID from the data, not from the name", () => {
    expect(findCityId(STATS, "McShoup, TX")).toEqual("mcshoup-tx");
  });

  test("errors if the city is not on the map", () => {
    expect(() => findCityId(STATS, "Mcshoup, TX")).toThrow(
      /'Mcshoup, TX' is not on the map.*'add-city' for a new city/,
    );
  });
});

test.describe("createNewCityId()", () => {
  test("creates the ID from the name", () => {
    expect(createNewCityId(STATS, "Shoup Ville, AZ")).toEqual("shoup-ville-az");
  });

  test("errors if the name is taken", () => {
    expect(() => createNewCityId(STATS, "McShoup, TX")).toThrow(
      /'McShoup, TX' is already on the map/,
    );
  });

  test("errors if the ID is taken by another name", () => {
    expect(() => createNewCityId(STATS, "Mcshoup, TX")).toThrow(
      /'McShoup, TX' is already on the map/,
    );
  });
});

test.describe("updateCoordinates()", () => {
  let originalData: string;
  const originalFilePath = "tests/data/original-data.geojson";
  const validUpdateFilePath = "tests/data/valid-update.geojson";

  test.beforeAll(async () => {
    // Save the original data for reverting the changes.
    originalData = await fs.readFile(originalFilePath, "utf8");
  });

  test.afterEach(async () => {
    // Revert the changes.
    await fs.writeFile(originalFilePath, originalData);
  });

  test("replaces the whole geometry of an existing city", async () => {
    const cityId = parseCityId("shoup-ville-az");
    await updateCoordinates(
      cityId,
      false,
      originalFilePath,
      validUpdateFilePath,
    );

    const updateData = JSON.parse(
      await fs.readFile(validUpdateFilePath, "utf8"),
    );
    const resultData: FeatureCollection = JSON.parse(
      await fs.readFile(originalFilePath, "utf8"),
    );

    const cityTargetData = resultData.features.find(
      (feature) => feature.properties?.id === cityId,
    );
    // The city was a Polygon, and the update is a MultiPolygon.
    expect(cityTargetData).toEqual({
      type: "Feature",
      properties: { id: cityId },
      geometry: updateData.features[0].geometry,
    });
  });

  test("adds a new city when add is set", async () => {
    const updateFilePath = validUpdateFilePath;

    const cityId = parseCityId("parking-reform-now");
    await updateCoordinates(cityId, true, originalFilePath, updateFilePath);

    const rawUpdatedData = await fs.readFile(updateFilePath, "utf8");
    const updatedData = JSON.parse(rawUpdatedData);
    const updatedCoordinates = updatedData.features[0].geometry.coordinates;

    const rawResultData = await fs.readFile(originalFilePath, "utf8");
    const resultData = JSON.parse(rawResultData);

    const resultCityIds = resultData.features.map(
      (feature: Feature<Polygon>) => feature.properties?.id,
    );
    expect(resultCityIds).toEqual(["honolulu-hi", cityId, "shoup-ville-az"]);

    const cityTargetData = resultData.features.find(
      (feature: Feature<Polygon>) => feature.properties?.id === cityId,
    );
    expect(cityTargetData.properties).toEqual({
      id: cityId,
    });
    expect(cityTargetData.geometry.type).toEqual("MultiPolygon");
    expect(cityTargetData.geometry.coordinates).toEqual(updatedCoordinates);
  });

  test("validates the update file has exactly one `feature`", async () => {
    await expect(async () =>
      updateCoordinates(
        parseCityId("shoup-ville-az"),
        false,
        originalFilePath,
        "tests/data/too-many-updates.geojson",
      ),
    ).rejects.toThrow(/expects exactly one entry in `features`/);

    await expect(async () =>
      updateCoordinates(
        parseCityId("shoup-ville-az"),
        false,
        originalFilePath,
        "tests/data/empty-update.geojson",
      ),
    ).rejects.toThrow(/expects exactly one entry in `features`/);
  });

  test("errors gracefully if update file not found", async () => {
    await expect(async () =>
      updateCoordinates(
        parseCityId("shoup-ville-az"),
        false,
        originalFilePath,
        "tests/data/does-not-exist",
      ),
    ).rejects.toThrow(/tests\/data\/does-not-exist/);
  });

  test("errors gracefully if original data file not found", async () => {
    await expect(async () =>
      updateCoordinates(
        parseCityId("shoup-ville-az"),
        false,
        "tests/data/does-not-exist",
        validUpdateFilePath,
      ),
    ).rejects.toThrow(/tests\/data\/does-not-exist/);
  });
});

test.describe("updateParkingLots()", () => {
  const cityId = parseCityId("parking-reform-now");
  const updateFilePath = "tests/data/parking-lot-data.geojson";
  const existingDataPath = "tests/data/existing-lot-data.geojson";
  const newDataPath = "tests/data/new-parking-lot.geojson";
  let existingData: string;

  test.beforeAll(async () => {
    existingData = await fs.readFile(existingDataPath, "utf8");
  });

  test.afterEach(async () => {
    // Revert the changes.
    await fs.writeFile(existingDataPath, existingData);
    await fs.rm(newDataPath, { force: true });
  });

  const expectUpdatedFile = async (filePath: string) => {
    const updateData = JSON.parse(await fs.readFile(updateFilePath, "utf8"));
    const result = JSON.parse(await fs.readFile(filePath, "utf8"));
    expect(result).toEqual({
      type: "Feature",
      properties: { id: cityId },
      geometry: updateData.features[0].geometry,
    });
  };

  test("adds a new city", async () => {
    await updateParkingLots(cityId, true, updateFilePath, newDataPath);
    await expectUpdatedFile(newDataPath);
  });

  test("replaces the whole geometry of an existing city", async () => {
    // The lots were a Polygon, and the update is a MultiPolygon.
    await updateParkingLots(cityId, false, updateFilePath, existingDataPath);
    await expectUpdatedFile(existingDataPath);
  });
});
