import assert from "node:assert/strict";
import test from "node:test";
import {
  chooseBolt,
  boltInput,
  type WorkshopStack,
} from "../src/lib/calculators/workshop-bolt-length.ts";

const base: WorkshopStack = {
  d: 8,
  plates: [10, 15],
  headWasher: false,
  joint: { type: "nut", projection: 2.5, nutWasher: false },
};

test("ISO 4017 M8 nominal projection and DIN 985 locknut stack with two washers", () => {
  const nut = chooseBolt(base)!;
  assert.equal(nut.min, 34.3);
  assert.equal(nut.options[0].length, 35);
  assert.equal(nut.options[0].reach, 3.2);
  assert.equal(nut.options[0].check, false);
  const lock = chooseBolt({
    ...base,
    headWasher: true,
    joint: { type: "lock", nutWasher: true, projection: 3.75 },
  })!;
  assert.equal(lock.grip, 28.2);
  assert.equal(lock.min, 39.95);
  assert.deepEqual(
    lock.options.map((o) => [o.length, o.reach, o.check]),
    [
      [40, 3.8, true],
      [45, 8.8, false],
    ],
  );
});

test("insertion bounds include the head washer, never a hidden nut washer", () => {
  const select = (minDepth: number, usable: number) =>
    chooseBolt({ ...base, headWasher: true, joint: { type: "tap", minDepth, usable } })!.options;
  assert.deepEqual(
    select(8.4, 13.4).map((o) => [o.length, o.reach, o.check]),
    [
      [35, 8.4, true],
      [40, 13.4, true],
    ],
  );
  assert.deepEqual(select(8.401, 13.399), []);
  assert.deepEqual(select(14, 13), []);
  assert.deepEqual(
    select(9, 14).map((o) => o.length),
    [40],
  );
});

test("grade A diameter-specific limits, thread runout and invalid inputs", () => {
  assert.equal(chooseBolt({ ...base, plates: [70.7] })!.options.length, 1);
  assert.deepEqual(chooseBolt({ ...base, plates: [70.701] })!.options, []);
  assert.deepEqual(chooseBolt({ ...base, plates: [1] })!.options, []);
  assert.equal(chooseBolt({ ...base, plates: [3] })!.shortGrip, true);
  assert.equal(chooseBolt({ ...base, d: 16, plates: [8] })!.options[0].length, 30);
  assert.equal(chooseBolt({ ...base, d: 9 }), null);
  for (const value of ["", "0", "-1", "1.0001", "1e4", "Infinity", "4,4.2"])
    assert.equal(chooseBolt({ ...base, plates: [5, boltInput(value)] }), null);
  assert.equal(boltInput("3,125"), 3.125);
});
