/** Cuts lines and polygons at the edges of a frame. */
import type { Frame } from "./frame.ts";
import type { Line, Point, Ring } from "./lines.ts";

const interpolate = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [
  ax + (bx - ax) * t,
  ay + (by - ay) * t,
];

/** Returns the part of a segment in the frame, by Liang and Barsky's algorithm. */
function clipSegment(a: Point, b: Point, frame: Frame): [Point, Point] | null {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const edges = [
    [-dx, a[0] - frame.west],
    [dx, frame.east - a[0]],
    [-dy, a[1] - frame.south],
    [dy, frame.north - a[1]],
  ] as const;
  // Parallel to an edge, and on the far side of it.
  if (edges.some(([step, room]) => step === 0 && room < 0)) return null;

  const start = Math.max(
    0,
    ...edges.filter(([step]) => step < 0).map(([step, room]) => room / step),
  );
  const end = Math.min(
    1,
    ...edges.filter(([step]) => step > 0).map(([step, room]) => room / step),
  );
  if (start >= end) return null;
  return [
    start === 0 ? a : interpolate(a, b, start),
    end === 1 ? b : interpolate(a, b, end),
  ];
}

/** Returns the parts of a line in the frame. A line that leaves it and comes back has several. */
export function clipLine(line: Line, frame: Frame): Line[] {
  const parts: Point[][] = [];
  let current: Point[] | null = null;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const clipped = clipSegment(a, b, frame);
    if (!clipped) {
      current = null;
      continue;
    }
    if (!current) {
      current = [clipped[0]];
      parts.push(current);
    }
    current.push(clipped[1]);
    if (clipped[1] !== b) current = null;
  }
  return parts;
}

/**
 * Returns the part of a ring in the frame, by Sutherland and Hodgman's algorithm. It is always one ring: where the
 * frame cuts a shape in two, the halves stay joined along the edge, which shows only if a picture outlines it.
 */
export function clipRing(ring: Ring, frame: Frame): Ring {
  const sides: [axis: 0 | 1, limit: number, sign: 1 | -1][] = [
    [0, frame.west, 1],
    [0, frame.east, -1],
    [1, frame.south, 1],
    [1, frame.north, -1],
  ];
  const clipped = sides.reduce<Line>((points, [axis, limit, sign]) => {
    const isKept = (point: Point) => (point[axis] - limit) * sign >= 0;
    return points.flatMap((point, i) => {
      const previous = points.at(i - 1)!;
      const crossing = () =>
        interpolate(
          previous,
          point,
          (limit - previous[axis]) / (point[axis] - previous[axis]),
        );
      if (isKept(point)) {
        return isKept(previous) ? [point] : [crossing(), point];
      }
      return isKept(previous) ? [crossing()] : [];
    });
  }, ring.slice(1));
  return clipped.length === 0 ? [] : [...clipped, clipped[0]!];
}
