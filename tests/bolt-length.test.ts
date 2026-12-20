import assert from "node:assert/strict";
import test from "node:test";
import { boltLength, type BoltStack } from "../src/lib/calculators/bolt-length.ts";

const stack: BoltStack = {
  thread: 8,
  thickness: 20,
  head: { kind: "plain" },
  joint: { kind: "nut", nut: 6.5, washers: 1.5, projection: 2 },
};

test("through bolt adds nut, washers and projection, or checks an existing length", () => {
  assert.equal(boltLength(stack)?.min, 30);
  const check = boltLength({ ...stack, length: 29 });
  assert.equal(check?.reach, 1);
  assert.equal(check?.status, "short");
  assert.equal(boltLength({ ...stack, length: 30 })?.status, "within");
});

test("flat head includes the cone, while a cylindrical pocket lowers the datum", () => {
  const flush = boltLength({ ...stack, head: { kind: "cone", diameter: 17, angle: 90 } });
  assert.equal(flush?.hole, 9);
  assert.ok(flush && Math.abs(flush.depth - 4) < 1e-12);
  assert.equal(flush.min, 30);
  const recessed = boltLength({
    ...stack,
    head: { kind: "pocket", diameter: 13, height: 8, radial: 0.5, setback: 1 },
  });
  assert.equal(recessed?.diameter, 14);
  assert.equal(recessed?.depth, 9);
  assert.equal(recessed?.min, 21);
});

test("blind limits include both endpoints and flag impossible engagement", () => {
  const joint = { kind: "blind", engagement: 10, usable: 15 } as const;
  const blind = { ...stack, joint };
  assert.equal(boltLength(blind)?.max, 35);
  for (const [length, status] of [
    [29.99, "short"],
    [30, "within"],
    [35, "within"],
    [35.01, "deep"],
  ] as const) {
    assert.equal(boltLength({ ...blind, length })?.status, status);
  }
  assert.equal(boltLength({ ...blind, joint: { ...joint, usable: 9 } })?.status, "impossible");
});

test("rejects malformed or unsupported geometry, including recess through the plate", () => {
  for (const thickness of [NaN, Infinity, -1, 0])
    assert.equal(boltLength({ ...stack, thickness }), null);
  assert.equal(boltLength({ ...stack, thread: 7 }), null);
  assert.equal(boltLength({ ...stack, length: 0 }), null);
  assert.equal(boltLength({ ...stack, head: { kind: "cone", diameter: 9, angle: 90 } }), null);
  assert.equal(boltLength({ ...stack, head: { kind: "cone", diameter: 17, angle: 180 } }), null);
  assert.equal(
    boltLength({ ...stack, thickness: 4, head: { kind: "cone", diameter: 17, angle: 90 } }),
    null,
  );
  assert.equal(
    boltLength({
      ...stack,
      head: { kind: "pocket", diameter: 13, height: 8, radial: -1, setback: 0 },
    }),
    null,
  );
});
