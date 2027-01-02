/**
 * Gets streets and water from OpenStreetMap, through a server that a small non-profit runs on donations. Its terms allow
 * any project, and ask for few requests at a time and a User-Agent that says how to reach us:
 * https://overpass.private.coffee/
 *
 * *Rejected: the main server, overpass-api.de, because it is for OpenStreetMap's own community.*
 */
import { setTimeout as sleep } from "node:timers/promises";

import type { Area } from "./clip.ts";
import { askOnce, findSharedFolder } from "./savedAnswers.ts";

const SERVER = "https://overpass.private.coffee/api/interpreter";
const USER_AGENT =
  "parking-lot-map (https://github.com/ParkingReformNetwork/parking-lot-map)";

/** When the server is busy, it asks for at least 10 seconds. */
const PAUSES_BEFORE_RETRY_S = [15, 30, 60, 120, 240];

interface LatLon {
  lat: number;
  lon: number;
}

export interface OsmWay {
  type: "way";
  tags: Record<string, string>;
  geometry: LatLon[];
}

export interface OsmRelation {
  type: "relation";
  tags: Record<string, string>;
  members: { type: string; role: string; geometry?: LatLon[] }[];
}

export type OsmElement = OsmWay | OsmRelation;

type Answer =
  | { kind: "ok"; elements: OsmElement[] }
  | { kind: "busy"; reason: string }
  | { kind: "error"; reason: string };

export function readAnswer(status: number, body: string): Answer {
  if ([429, 502, 503, 504].includes(status)) {
    return { kind: "busy", reason: `status ${status}` };
  }
  if (status !== 200) {
    return { kind: "error", reason: `status ${status}: ${body}` };
  }
  const { elements, remark } = JSON.parse(body) as {
    elements: OsmElement[];
    remark?: string;
  };
  // A query that runs out of time or memory still has the status 200, with only some of the elements.
  return remark ? { kind: "busy", reason: remark } : { kind: "ok", elements };
}

function buildQuery({ west, south, east, north }: Area): string {
  return `
    [out:json][timeout:60][bbox:${south},${west},${north},${east}];
    (
      way[highway~"^((motorway|trunk|primary|secondary|tertiary)(_link)?|unclassified|residential|living_street|pedestrian)$"];
      way[natural~"^(water|coastline)$"];
      relation[type=multipolygon][natural=water];
    );
    out geom;`;
}

async function request(query: string): Promise<Answer> {
  try {
    const response = await fetch(SERVER, {
      method: "POST",
      headers: { "User-Agent": USER_AGENT },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(90_000),
    });
    return readAnswer(response.status, await response.text());
  } catch (err: unknown) {
    return { kind: "busy", reason: (err as Error).message };
  }
}

async function askUntilAnswered(query: string): Promise<OsmElement[]> {
  for (const pause of [...PAUSES_BEFORE_RETRY_S, null]) {
    const answer = await request(query);
    if (answer.kind === "ok") return answer.elements;
    if (answer.kind === "error" || pause === null) {
      throw new Error(
        `Overpass gave no streets: ${answer.reason}. Everything else is saved, so you only need to run 'pnpm -F scripts update-streets' later.`,
      );
    }
    console.log(
      `Overpass is busy (${answer.reason}). Trying again in ${pause} seconds.`,
    );
    await sleep(pause * 1000);
  }
  throw new Error("Unreachable");
}

const ANSWERS_FOLDER = "overpass-answers";

export async function fetchStreetsAndWater(area: Area): Promise<OsmElement[]> {
  const query = buildQuery(area);
  return askOnce(findSharedFolder(ANSWERS_FOLDER), query, () =>
    askUntilAnswered(query),
  );
}
