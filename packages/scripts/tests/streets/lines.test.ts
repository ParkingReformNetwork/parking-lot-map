import { expect, test } from "@playwright/test";

import { joinLines, type Line, simplify } from "../../src/streets/lines";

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
