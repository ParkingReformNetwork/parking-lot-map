import { expect, test } from "@playwright/test";

import { createStreets } from "../../src/streets/createStreets";
import type { Frame } from "../../src/streets/frame";
import type { OsmElement } from "../../src/streets/overpass";

const FRAME: Frame = { west: 0, south: 0, east: 10, north: 10 };

type Points = [lng: number, lat: number][];

const toGeometry = (points: Points) =>
  points.map(([lon, lat]) => ({ lat, lon }));

const way = (tags: Record<string, string>, points: Points): OsmElement => ({
  type: "way",
  tags,
  geometry: toGeometry(points),
});

function findShapes(elements: OsmElement[]) {
  const { features } = createStreets(elements, FRAME);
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
