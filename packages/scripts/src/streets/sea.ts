/** OpenStreetMap has no shape for the sea, only the coast, which it always draws with the water on its right. */
import { clipLine } from "./clip.ts";
import type { Frame } from "./frame.ts";
import {
  isRing,
  joinLines,
  type Line,
  type Point,
  type Ring,
} from "./lines.ts";

function isInside([x, y]: Point, { west, south, east, north }: Frame): boolean {
  return x >= west && x <= east && y >= south && y <= north;
}

/** How far a point is around the frame's edge: clockwise from 0 in the northwest, and 1 more at each corner. */
function findEdgePosition([x, y]: Point, frame: Frame): number {
  const { west, south, east, north } = frame;
  const fromWest = (x - west) / (east - west);
  const fromNorth = (north - y) / (north - south);
  const edges = [
    { position: fromWest, distance: fromNorth },
    { position: 1 + fromNorth, distance: 1 - fromWest },
    { position: 3 - fromWest, distance: 1 - fromNorth },
    { position: (4 - fromNorth) % 4, distance: fromWest },
  ];
  return edges.reduce((a, b) => (b.distance < a.distance ? b : a)).position;
}

const findCorners = ({ west, south, east, north }: Frame): Point[] => [
  [west, north],
  [east, north],
  [east, south],
  [west, south],
];

/** A stretch of coast from one edge of the frame to another, and where on the edge it starts and ends. */
interface Coast {
  line: Line;
  start: number;
  end: number;
}

function clipCoast(line: Line, frame: Frame): Coast[] {
  // Start a ring outside the frame, so that no stretch is cut in two where the ring happens to start.
  const i = isRing(line)
    ? line.findIndex((point) => !isInside(point, frame))
    : 0;
  const fromOutside =
    i === 0 ? line : [...line.slice(i), ...line.slice(1, i + 1)];
  return clipLine(fromOutside, frame).map((clipped) => ({
    line: clipped,
    start: findEdgePosition(clipped[0]!, frame),
    end: findEdgePosition(clipped.at(-1)!, frame),
  }));
}

const measureClockwise = (from: number, to: number) => (to - from + 4) % 4;

function findCornersBetween(from: number, to: number, frame: Frame): Point[] {
  return findCorners(frame)
    .map((corner, i) => ({ corner, distance: measureClockwise(from, i) }))
    .filter(({ distance }) => distance < measureClockwise(from, to))
    .sort((a, b) => a.distance - b.distance)
    .map(({ corner }) => corner);
}

/** Follows each coast until it leaves the frame, then the edge clockwise until a coast comes back in. */
function joinCoasts(coasts: readonly Coast[], frame: Frame): Ring[] {
  const seas: Ring[] = [];
  const remaining = new Set(coasts);
  while (remaining.size > 0) {
    const first = [...remaining][0]!;
    const outline: Point[] = [];
    let coast = first;
    do {
      remaining.delete(coast);
      const { line, end } = coast;
      const next = [first, ...remaining].reduce((a, b) =>
        measureClockwise(end, b.start) < measureClockwise(end, a.start) ? b : a,
      );
      outline.push(...line, ...findCornersBetween(end, next.start, frame));
      coast = next;
    } while (coast !== first);
    seas.push([...outline, outline[0]!]);
  }
  return seas;
}

/** Returns the outlines of the sea, and of the islands that are whole in the frame. */
export function findSea(
  coastlines: readonly Line[],
  frame: Frame,
): { seas: Ring[]; islands: Ring[] } {
  const lines = joinLines(coastlines, { canReverse: false });
  const isWholeIsland = (line: Line) =>
    isRing(line) && line.every((point) => isInside(point, frame));
  const islands = lines.filter(isWholeIsland);
  const coasts = lines
    .filter((line) => !isWholeIsland(line))
    .flatMap((line) => clipCoast(line, frame));

  if (coasts.length === 0 && islands.length > 0) {
    const corners = findCorners(frame);
    return { seas: [[...corners, corners[0]!]], islands };
  }
  return { seas: joinCoasts(coasts, frame), islands };
}
