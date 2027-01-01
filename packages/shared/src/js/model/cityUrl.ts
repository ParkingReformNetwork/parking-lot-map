import { parseCityId } from "./cityId";
import type { CityId } from "./types";

export function extractCityIdFromUrl(windowUrl: string): CityId | null {
  if (
    windowUrl.indexOf("#city=") === -1 &&
    // This was the legacy anchor link. We still read it.
    windowUrl.indexOf("#parking-reform-map=") === -1
  )
    return null;
  const anchor = windowUrl.split("#")[1];
  const arg = anchor.split("=")[1];
  if (!arg) return null;
  return parseCityId(arg.toLowerCase().replace(".", ""));
}

export function determineShareUrl(windowUrl: string, cityId: CityId): string {
  const [baseUrl] = windowUrl.split("#");
  return `${baseUrl}#city=${cityId}`;
}
