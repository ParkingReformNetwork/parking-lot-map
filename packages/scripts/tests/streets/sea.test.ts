import { expect, test } from "@playwright/test";

import type { Frame } from "../../src/streets/frame";
import type { Line } from "../../src/streets/lines";
import { findSea } from "../../src/streets/sea";

const FRAME: Frame = { west: 0, south: 0, east: 10, north: 10 };

test.describe("findSea()", () => {
  const island: Line = [
    [2, 2],
    [3, 2],
    [3, 3],
    [2, 2],
  ];

  test("is empty without a coast", () => {
    expect(findSea([], FRAME)).toEqual({ seas: [], islands: [] });
  });

  test("is on the right of the coast", () => {
    const north: Line = [
      [-1, 4],
      [11, 4],
    ];
    expect(findSea([north], FRAME).seas).toEqual([
      [
        [0, 4],
        [10, 4],
        [10, 0],
        [0, 0],
        [0, 4],
      ],
    ]);
    expect(findSea([[...north].reverse()], FRAME).seas).toEqual([
      [
        [10, 4],
        [0, 4],
        [0, 0],
        [10, 0],
        [10, 4],
      ].map(([x, y]) => [x, y === 0 ? 10 : y]),
    ]);
  });

  test("is one shape between two coasts, however many lines draw them", () => {
    const coast: Line[] = [
      [
        [5, 6],
        [-1, 6],
      ],
      [
        [-1, 8],
        [11, 8],
      ],
      [
        [11, 6],
        [5, 6],
      ],
    ];
    expect(findSea(coast, FRAME).seas).toEqual([
      [
        [10, 6],
        [5, 6],
        [0, 6],
        [0, 8],
        [10, 8],
        [10, 6],
      ],
    ]);
  });

  test("surrounds an island", () => {
    expect(findSea([island], FRAME)).toEqual({
      seas: [
        [
          [0, 10],
          [10, 10],
          [10, 0],
          [0, 0],
          [0, 10],
        ],
      ],
      islands: [island],
    });
  });

  test("is whole where a peninsula's outline starts inside the frame", () => {
    const land: Line = [
      [5, 5],
      [5, 15],
      [-5, 15],
      [-5, 5],
      [5, 5],
    ];
    expect(findSea([land], FRAME).seas).toEqual([
      [
        [0, 5],
        [5, 5],
        [5, 10],
        [10, 10],
        [10, 0],
        [0, 0],
        [0, 5],
      ],
    ]);
  });
});
