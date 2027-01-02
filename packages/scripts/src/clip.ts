/** Cuts lines and polygons at the edges of an area, and leaves out the points that a picture of it can't show. */

/** A longitude and a latitude. */
export type Point = readonly [number, number];
export type Line = readonly Point[];
/** A line whose last point is its first. */
export type Ring = Line;

export interface Area {
  west: number;
  south: number;
  east: number;
  north: number;
}

export function isRing(line: Line): boolean {
  const [first, last] = [line[0], line.at(-1)];
  return (
    line.length > 3 && first?.[0] === last?.[0] && first?.[1] === last?.[1]
  );
}

function isInside([x, y]: Point, { west, south, east, north }: Area): boolean {
  return x >= west && x <= east && y >= south && y <= north;
}

const interpolate = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [
  ax + (bx - ax) * t,
  ay + (by - ay) * t,
];

/** Returns the part of a segment in the area, by Liang and Barsky's algorithm. */
function clipSegment(a: Point, b: Point, area: Area): [Point, Point] | null {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const edges = [
    [-dx, a[0] - area.west],
    [dx, area.east - a[0]],
    [-dy, a[1] - area.south],
    [dy, area.north - a[1]],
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

/** Returns the parts of a line in the area. A line that leaves it and comes back has several. */
export function clipLine(line: Line, area: Area): Line[] {
  const parts: Point[][] = [];
  let current: Point[] | null = null;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const clipped = clipSegment(a, b, area);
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
 * Returns the part of a ring in the area, by Sutherland and Hodgman's algorithm. It is always one ring: where the
 * area cuts a shape in two, the halves stay joined along the edge, which shows only if a picture outlines it.
 */
export function clipRing(ring: Ring, area: Area): Ring {
  const sides: [axis: 0 | 1, limit: number, sign: 1 | -1][] = [
    [0, area.west, 1],
    [0, area.east, -1],
    [1, area.south, 1],
    [1, area.north, -1],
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

/** Joins lines that end where another starts. With `canReverse`, they may also meet end to end. */
export function joinLines(
  lines: readonly Line[],
  { canReverse }: { canReverse: boolean },
): Line[] {
  const isSame = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];
  const left = lines.filter((line) => line.length > 1);
  const joined: Line[] = [];
  while (left.length > 0) {
    let line = left.pop()!;
    while (!isRing(line)) {
      const [start, end] = [line[0]!, line.at(-1)!];
      const i = left.findIndex((other) => {
        const ends = [other[0]!, other.at(-1)!];
        return canReverse
          ? ends.some((point) => isSame(point, start) || isSame(point, end))
          : isSame(ends[0]!, end) || isSame(ends[1]!, start);
      });
      if (i === -1) break;
      const other = left.splice(i, 1)[0]!;
      if (isSame(other[0]!, end)) line = [...line, ...other.slice(1)];
      else if (isSame(other.at(-1)!, start))
        line = [...other, ...line.slice(1)];
      else if (isSame(other[0]!, start))
        line = [...[...other].reverse(), ...line.slice(1)];
      else line = [...line, ...[...other].reverse().slice(1)];
    }
    joined.push(line);
  }
  return joined;
}

/** How far a point is around the area's edge: clockwise from 0 in the northwest, and 1 more at each corner. */
function findEdgePosition([x, y]: Point, area: Area): number {
  const { west, south, east, north } = area;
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

const findCorners = ({ west, south, east, north }: Area): Point[] => [
  [west, north],
  [east, north],
  [east, south],
  [west, south],
];

/**
 * Returns the outlines of the sea, and of the islands that are whole in the area. OpenStreetMap has no shape for the
 * sea, only the coast, which it always draws with the water on its right.
 */
export function findSea(
  coast: readonly Line[],
  area: Area,
): { seas: Ring[]; islands: Ring[] } {
  const lines = joinLines(coast, { canReverse: false });
  const isWhole = (line: Line) =>
    isRing(line) && line.every((point) => isInside(point, area));
  const islands = lines.filter(isWhole);

  const parts = lines
    .filter((line) => !isWhole(line))
    .flatMap((line) => {
      if (!isRing(line)) return clipLine(line, area);
      // Start outside the area, so that no part is cut in two where the ring happens to start.
      const i = line.findIndex((point) => !isInside(point, area));
      return clipLine([...line.slice(i), ...line.slice(1, i + 1)], area);
    })
    .map((line) => ({
      line,
      start: findEdgePosition(line[0]!, area),
      end: findEdgePosition(line.at(-1)!, area),
    }));

  const corners = findCorners(area);
  if (parts.length === 0) {
    const everywhere = [...corners, corners[0]!];
    return { seas: islands.length > 0 ? [everywhere] : [], islands };
  }

  // Follow the coast until it leaves the area, then the edge clockwise until the coast comes back in.
  const seas: Ring[] = [];
  const left = new Set(parts);
  while (left.size > 0) {
    const [first] = left;
    let part = first!;
    const ring: Point[] = [];
    do {
      left.delete(part);
      ring.push(...part.line);
      const { end } = part;
      const distanceTo = (position: number) => (position - end + 4) % 4;
      const next = [first!, ...left].reduce((a, b) =>
        distanceTo(b.start) < distanceTo(a.start) ? b : a,
      );
      const passed = corners
        .map((corner, i) => ({ corner, distance: distanceTo(i) }))
        .filter(({ distance }) => distance < distanceTo(next.start))
        .sort((a, b) => a.distance - b.distance)
        .map(({ corner }) => corner);
      ring.push(...passed);
      part = next;
    } while (part !== first);
    seas.push([...ring, ring[0]!]);
  }
  return { seas, islands };
}

export function contains(ring: Ring, [x, y]: Point): boolean {
  return ring.slice(1).reduce((isIn, [bx, by], i) => {
    const [ax, ay] = ring[i]!;
    const isCrossed =
      ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
    return isCrossed ? !isIn : isIn;
  }, false);
}

function measureDistance([x, y]: Point, a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  const t =
    length === 0
      ? 0
      : Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / length));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}

/** Leaves out the points closer than `tolerance` to the line without them, by Douglas and Peucker's algorithm. */
export function simplify(line: Line, tolerance: number): Line {
  if (line.length < 3) return line;
  const [first, last] = [line[0]!, line.at(-1)!];
  const farthest = line.slice(1, -1).reduce(
    (best, point, i) => {
      const distance = measureDistance(point, first, last);
      return distance > best.distance ? { distance, index: i + 1 } : best;
    },
    { distance: 0, index: 0 },
  );
  if (farthest.distance <= tolerance) return [first, last];
  return [
    ...simplify(line.slice(0, farthest.index + 1), tolerance).slice(0, -1),
    ...simplify(line.slice(farthest.index), tolerance),
  ];
}
