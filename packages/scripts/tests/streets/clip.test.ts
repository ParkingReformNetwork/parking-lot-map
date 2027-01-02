import { expect, test } from "@playwright/test";

import { clipLine, clipRing } from "../../src/streets/clip";
import type { Frame } from "../../src/streets/frame";
import type { Line } from "../../src/streets/lines";

const FRAME: Frame = { west: 0, south: 0, east: 10, north: 10 };

test.describe("clipLine()", () => {
  const cases: { name: string; line: Line; expected: Line[] }[] = [
    {
      name: "keeps a line inside",
      line: [
        [1, 1],
        [2, 5],
      ],
      expected: [
        [
          [1, 1],
          [2, 5],
        ],
      ],
    },
    {
      name: "drops a line outside",
      line: [
        [11, 1],
        [12, 5],
      ],
      expected: [],
    },
    {
      name: "drops a line that passes a corner",
      line: [
        [-1, 10],
        [1, 12],
      ],
      expected: [],
    },
    {
      name: "keeps the middle of a line that crosses",
      line: [
        [-5, 5],
        [15, 5],
      ],
      expected: [
        [
          [0, 5],
          [10, 5],
        ],
      ],
    },
    {
      name: "splits a line that leaves and comes back",
      line: [
        [5, 5],
        [15, 5],
        [15, 6],
        [5, 6],
      ],
      expected: [
        [
          [5, 5],
          [10, 5],
        ],
        [
          [10, 6],
          [5, 6],
        ],
      ],
    },
  ];
  for (const { name, line, expected } of cases) {
    test(name, () => expect(clipLine(line, FRAME)).toEqual(expected));
  }
});

test.describe("clipRing()", () => {
  test("cuts a corner at both edges", () => {
    const ring: Line = [
      [5, 5],
      [5, 15],
      [15, 15],
      [15, 5],
      [5, 5],
    ];
    expect(clipRing(ring, FRAME)).toEqual([
      [5, 10],
      [10, 10],
      [10, 5],
      [5, 5],
      [5, 10],
    ]);
  });

  test("returns the whole frame for a ring around it", () => {
    const ring: Line = [
      [-5, -5],
      [-5, 15],
      [15, 15],
      [15, -5],
      [-5, -5],
    ];
    const clipped = clipRing(ring, FRAME);
    expect(clipped).toHaveLength(5);
    expect(new Set(clipped.map(String))).toEqual(
      new Set(["0,0", "0,10", "10,10", "10,0"]),
    );
  });

  test("is empty for a ring outside", () => {
    expect(
      clipRing(
        [
          [11, 11],
          [11, 12],
          [12, 12],
          [11, 11],
        ],
        FRAME,
      ),
    ).toEqual([]);
  });
});
