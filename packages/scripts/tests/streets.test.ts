import { expect, test } from "@playwright/test";

import type { Area } from "../src/clip";
import type { Shape } from "../src/newShape";
import type { OsmElement } from "../src/overpass";
import { createStreets, findFrame, isUpToDate } from "../src/streets";

const AREA: Area = { west: 0, south: 0, east: 10, north: 10 };

type Points = [lng: number, lat: number][];

const toGeometry = (points: Points) =>
  points.map(([lon, lat]) => ({ lat, lon }));

const way = (tags: Record<string, string>, points: Points): OsmElement => ({
  type: "way",
  tags,
  geometry: toGeometry(points),
});

function findShapes(elements: OsmElement[]) {
  const { features } = createStreets(elements, AREA);
  return Object.fromEntries(
    features.map(({ properties, geometry }) => [
      properties.kind,
      geometry.coordinates,
    ]),
  );
}

const NOTHING = { water: [], narrow: [], medium: [], wide: [] };

test.describe("createStreets()", () => {
  test("sorts the streets by width, and cuts them at the edge", () => {
    expect(
      findShapes([
        way({ highway: "residential" }, [
          [1, 1],
          [2, 2],
        ]),
        way({ highway: "motorway" }, [
          [5, 5],
          [15, 5],
        ]),
        way({ highway: "motorway_link" }, [
          [1.123456, 3],
          [2, 3],
        ]),
      ]),
    ).toEqual({
      water: [],
      narrow: [
        [
          [1, 1],
          [2, 2],
        ],
      ],
      medium: [
        [
          [1.12346, 3],
          [2, 3],
        ],
      ],
      wide: [
        [
          [5, 5],
          [10, 5],
        ],
      ],
    });
  });

  test("leaves out tunnels and squares", () => {
    expect(
      findShapes([
        way({ highway: "motorway", tunnel: "yes" }, [
          [1, 1],
          [2, 2],
        ]),
        way({ highway: "pedestrian", area: "yes" }, [
          [1, 1],
          [1, 2],
          [2, 2],
          [1, 1],
        ]),
      ]),
    ).toEqual(NOTHING);
  });

  test("joins the lines of a lake, with its island", () => {
    const member = (role: string, points: Points) => ({
      type: "way",
      role,
      geometry: toGeometry(points),
    });
    const lake: OsmElement = {
      type: "relation",
      tags: { natural: "water" },
      members: [
        member("outer", [
          [1, 1],
          [1, 5],
          [5, 5],
        ]),
        member("outer", [
          [1, 1],
          [5, 1],
          [5, 5],
        ]),
        member("inner", [
          [2, 2],
          [2, 3],
          [3, 3],
          [2, 2],
        ]),
        // Another part of the lake, without the island.
        member("outer", [
          [7, 7],
          [7, 8],
          [8, 8],
          [7, 7],
        ]),
      ],
    };
    const { water } = findShapes([lake]);
    expect(water).toHaveLength(2);
    const byRings = [...(water as Points[][])].sort(
      (a, b) => b.length - a.length,
    );
    expect(byRings.map((rings) => rings.map((ring) => ring.length))).toEqual([
      [5, 4],
      [4],
    ]);
  });

  test("fills the sea beside the coast", () => {
    expect(
      findShapes([
        way({ natural: "coastline" }, [
          [-1, 4],
          [11, 4],
        ]),
      ]),
    ).toEqual({
      ...NOTHING,
      water: [
        [
          [
            [10, 4],
            [10, 0],
            [0, 0],
            [0, 4],
            [10, 4],
          ],
        ],
      ],
    });
  });
});

test.describe("findFrame()", () => {
  const square = (height: number, width: number, lat: number) =>
    findFrame({
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [0, lat],
            [0, lat + height],
            [width, lat + height],
            [0, lat],
          ],
        ],
      ],
    });

  test("centers a tall city, with room around it", () => {
    expect(square(0.8, 0.1, -0.4)).toEqual({
      west: -0.61667,
      south: -0.5,
      east: 0.71667,
      north: 0.5,
    });
  });

  test("fits a wide city, far from the equator", () => {
    const { west, south, east, north } = square(0.01, 0.8, 59.995);
    expect(east - west).toBeCloseTo(1, 4);
    // At 60° north, a degree of longitude is half as long as one of latitude.
    expect(north - south).toBeCloseTo((1 / 2) * (3 / 4), 4);
  });
});

test("isUpToDate() is false once the boundary reaches further", () => {
  const boundary = (east: number): Shape => ({
    type: "Polygon",
    coordinates: [
      [
        [0, 0],
        [0, 1],
        [east, 1],
        [0, 0],
      ],
    ],
  });
  const streets = createStreets([], findFrame(boundary(2)));
  expect(isUpToDate(streets, boundary(2))).toBe(true);
  expect(isUpToDate(streets, boundary(3))).toBe(false);
});
