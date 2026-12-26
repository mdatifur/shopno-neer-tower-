import test from "node:test";
import assert from "node:assert/strict";
import { separation } from "../app/timeline.mjs";
test("tower opens, holds and closes", () =>
  assert.deepEqual(
    [-0.1, 0.06, 0.15, 0.55, 0.65, 0.94, 1.1].map(separation),
    [0, 0, 0, 1, 1, 0, 0],
  ));
test("reversing from either side gives the same midway configuration", () => {
  for (let i = 0; i <= 100; i++)
    assert(
      Math.abs(
        separation(0.15 + (0.32 * i) / 100) -
          separation(0.94 - (0.24 * i) / 100),
      ) < 1e-8,
    );
});
