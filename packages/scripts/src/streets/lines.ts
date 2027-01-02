/** A longitude and a latitude. */
export type Point = readonly [number, number];
export type Line = readonly Point[];
/** A line whose last point is its first. */
export type Ring = Line;

export function isRing(line: Line): boolean {
  const [first, last] = [line[0], line.at(-1)];
  return (
    line.length > 3 && first?.[0] === last?.[0] && first?.[1] === last?.[1]
  );
}

export function contains(ring: Ring, [x, y]: Point): boolean {
  return ring.slice(1).reduce((isIn, [bx, by], i) => {
    const [ax, ay] = ring[i]!;
    const isCrossed =
      ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
    return isCrossed ? !isIn : isIn;
  }, false);
}

/** Joins lines that end where another starts. With `canReverse`, they may also meet end to end. */
export function joinLines(
  lines: readonly Line[],
  { canReverse }: { canReverse: boolean },
): Line[] {
  const isSame = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];
  const remaining = lines.filter((line) => line.length > 1);
  const joined: Line[] = [];
  while (remaining.length > 0) {
    let line = remaining.pop()!;
    while (!isRing(line)) {
      const [start, end] = [line[0]!, line.at(-1)!];
      const i = remaining.findIndex((other) => {
        const ends = [other[0]!, other.at(-1)!];
        return canReverse
          ? ends.some((point) => isSame(point, start) || isSame(point, end))
          : isSame(ends[0]!, end) || isSame(ends[1]!, start);
      });
      if (i === -1) break;
      const other = remaining.splice(i, 1)[0]!;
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
