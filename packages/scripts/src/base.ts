import fs from "node:fs/promises";
import { parseCityIdFromJson } from "@prn-parking-lots/shared/src/js/model/cityId.ts";
import type { CityId } from "@prn-parking-lots/shared/src/js/model/types";
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  MultiPolygon,
  Polygon,
} from "geojson";
import { writeJson } from "./formatJson.ts";

export type Pkg = "primary" | "ct";

type CityGeometry = Polygon | MultiPolygon;

interface Args {
  pkg: Pkg;
  cityName: string;
  cityId: CityId;
}

export function determineArgs(
  scriptCommand: string,
  processArgv: string[],
): Args {
  if (processArgv.length !== 2) {
    throw new Error(
      `Must provide exactly two arguments: 1) either 'ct' or 'primary' for the app and 2) the city name. For example,
       pnpm -F scripts ${scriptCommand} 'primary' 'Columbus, OH'
       `,
    );
  }
  const [pkg, cityName] = processArgv;
  if (pkg !== "ct" && pkg !== "primary") {
    throw new Error(`Unrecognized package '${pkg}'. Must be 'ct' or 'primary'`);
  }
  const cityId = parseCityIdFromJson(cityName);
  return { pkg, cityName, cityId };
}

export async function readJson<T>(
  filePath: string,
  description: string,
): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    const { message } = err as Error;
    throw new Error(
      `Issue reading the ${description} file path ${filePath}: ${message}`,
    );
  }
}

export function compareIds(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

export async function updateCoordinates(
  cityId: CityId,
  addCity: boolean,
  originalFilePath: string,
  updateFilePath: string,
): Promise<void> {
  const newData = await readJson<
    FeatureCollection<CityGeometry, GeoJsonProperties>
  >(updateFilePath, "update");

  if (!Array.isArray(newData.features) || newData.features.length !== 1) {
    throw new Error(
      "The script expects exactly one entry in `features` because you can only update one city at a time.",
    );
  }

  const { geometry } = newData.features[0];

  const originalData = await readJson<
    FeatureCollection<CityGeometry, GeoJsonProperties>
  >(originalFilePath, "original data");

  if (addCity) {
    originalData.features.push({
      type: "Feature",
      properties: { id: cityId },
      geometry,
    });
  } else {
    const cityOriginalData = originalData.features.find(
      (feature) => feature?.properties?.id === cityId,
    );
    if (!cityOriginalData) {
      throw new Error(
        `City not found in ${originalFilePath}. To add a new city, use 'add-city' instead, e.g. pnpm -F scripts add-city 'primary' 'My City, AZ'`,
      );
    }
    cityOriginalData.geometry = geometry;
  }

  // Make sure the data is still sorted.
  originalData.features.sort((a, b) =>
    compareIds(a.properties?.id, b.properties?.id),
  );

  await writeJson(originalFilePath, originalData);
}

export async function updateParkingLots(
  cityId: CityId,
  addCity: boolean,
  updateFilePath: string,
  originalFilePath: string,
): Promise<void> {
  const newData = await readJson<
    FeatureCollection<CityGeometry, GeoJsonProperties>
  >(updateFilePath, "update");

  if (!Array.isArray(newData.features) || newData.features.length !== 1) {
    throw new Error(
      "The script expects exactly one entry in `features` because you can only update one city at a time.",
    );
  }

  const { geometry } = newData.features[0];

  if (!addCity) {
    const originalData = await readJson<
      Feature<CityGeometry, GeoJsonProperties>
    >(originalFilePath, "original data");
    originalData.geometry = geometry;

    await writeJson(originalFilePath, originalData);
    return;
  }

  const newFile = {
    type: "Feature",
    properties: { id: cityId },
    geometry,
  };
  await writeJson(originalFilePath, newFile);
}
