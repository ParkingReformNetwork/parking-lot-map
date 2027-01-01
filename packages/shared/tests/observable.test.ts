import { expect, test } from "@playwright/test";

import Observable from "../src/js/state/Observable.ts";

test.describe("Observable", () => {
  test("gives every subscriber the initial value, and then each new one", () => {
    const received: string[] = [];
    const observable = new Observable("count", 0);
    observable.subscribe("a", (value) => received.push(`a${value}`));
    observable.subscribe("b", (value) => received.push(`b${value}`));
    expect(received).toEqual([]);

    observable.initialize();
    observable.setValue(1);
    expect(received).toEqual(["a0", "b0", "a1", "b1"]);
    expect(observable.getValue()).toEqual(1);
  });

  test("errors if anything subscribes after it is initialized", () => {
    const observable = new Observable("count", 0);
    observable.initialize();
    expect(() => observable.subscribe("late", () => {})).toThrow(
      "Cannot add subscribers after initialization",
    );
  });

  test("errors if it is initialized twice", () => {
    const observable = new Observable("count", 0);
    observable.initialize();
    expect(() => observable.initialize()).toThrow(
      "Observable is already initialized",
    );
  });
});
