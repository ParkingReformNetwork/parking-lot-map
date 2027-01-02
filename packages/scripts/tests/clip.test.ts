import { expect, test } from "@playwright/test";

import {
  type Area,
  clipLine,
  clipRing,
  findSea,
  joinLines,
  type Line,
  simplify,
} from "../src/clip";

const AREA: Area = { west: 0, south: 0, east: 10, north: 10 };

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
    test(name, () => expect(clipLine(line, AREA)).toEqual(expected));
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
    expect(clipRing(ring, AREA)).toEqual([
      [5, 10],
      [10, 10],
      [10, 5],
      [5, 5],
      [5, 10],
    ]);
  });

  test("returns the whole area for a ring around it", () => {
    const ring: Line = [
      [-5, -5],
      [-5, 15],
      [15, 15],
      [15, -5],
      [-5, -5],
    ];
    const clipped = clipRing(ring, AREA);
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
        AREA,
      ),
    ).toEqual([]);
  });
});

test.describe("joinLines()", () => {
  const first: Line = [
    [0, 0],
    [1, 0],
  ];
  const second: Line = [
    [1, 0],
    [1, 1],
  ];
  const backwards: Line = [
    [0, 0],
    [1, 1],
  ];

  test("joins lines in any order, and reversed ones if allowed", () => {
    const [ring, ...others] = joinLines([second, backwards, first], {
      canReverse: true,
    });
    expect(others).toEqual([]);
    expect(ring).toHaveLength(4);
    expect(ring!.at(-1)).toEqual(ring![0]);
  });

  test("keeps the direction otherwise", () => {
    expect(joinLines([second, first], { canReverse: false })).toEqual([
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    ]);
    expect(joinLines([backwards, first], { canReverse: false })).toHaveLength(
      2,
    );
  });
});

test.describe("findSea()", () => {
  const island: Line = [
    [2, 2],
    [3, 2],
    [3, 3],
    [2, 2],
  ];

  test("is empty without a coast", () => {
    expect(findSea([], AREA)).toEqual({ seas: [], islands: [] });
  });

  test("is on the right of the coast", () => {
    const north: Line = [
      [-1, 4],
      [11, 4],
    ];
    expect(findSea([north], AREA).seas).toEqual([
      [
        [0, 4],
        [10, 4],
        [10, 0],
        [0, 0],
        [0, 4],
      ],
    ]);
    expect(findSea([[...north].reverse()], AREA).seas).toEqual([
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
    expect(findSea(coast, AREA).seas).toEqual([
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
    expect(findSea([island], AREA)).toEqual({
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

  test("is whole where a peninsula's outline starts inside the area", () => {
    const land: Line = [
      [5, 5],
      [5, 15],
      [-5, 15],
      [-5, 5],
      [5, 5],
    ];
    expect(findSea([land], AREA).seas).toEqual([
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

test.describe("simplify()", () => {
  test("drops points that barely bend the line", () => {
    expect(
      simplify(
        [
          [0, 0],
          [5, 0.5],
          [10, 0],
          [10, 5],
        ],
        1,
      ),
    ).toEqual([
      [0, 0],
      [10, 0],
      [10, 5],
    ]);
  });

  test("flattens a ring too small to see", () => {
    expect(
      simplify(
        [
          [0, 0],
          [0, 0.1],
          [0.1, 0],
          [0, 0],
        ],
        1,
      ),
    ).toHaveLength(2);
  });
});
