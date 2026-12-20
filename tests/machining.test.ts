import { test } from "node:test";
import assert from "node:assert/strict";
import { machining, boltCircle, taper } from "../src/lib/calculators/machining.ts";

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + " ≠ " + expected);
}
test("100 mm circumference at 600 rpm, direct and inverse feed", () => {
  const a = machining(100 / Math.PI, 60, false, 0.1, false, 4)!;
  close(a.rpm, 600);
  close(a.rate!, 240);
  const b = machining(100 / Math.PI, 600, true, 240, true, 4)!;
  close(b.vc, 60);
  close(b.step!, 0.1);
  close(machining(10, 900, true, 0.2, false)!.rate!, 180);
  assert.equal(machining(10, 900, true, null, false)!.rate, null);
  for (const z of [0, 1.2, Infinity]) assert.equal(machining(1, 1, false, 1, false, z), null);
  assert.equal(machining(0, 200, true, 1, false), null);
  assert.equal(machining(10, 200, true, -1, false), null);
});
test("square pattern starting on negative Y, shifted centre, adjacent chord inverse", () => {
  const a = boltCircle(4, 100, false, -90, 10, -20)!;
  assert.deepEqual(
    a.points.map((p) => [p.x, p.y]),
    [
      [10, -70],
      [60, -20],
      [10, 30],
      [-40, -20],
    ],
  );
  close(a.chord, Math.sqrt(5000));
  close(boltCircle(6, 25, true, 30, 0, 0)!.pcd, 50);
  close(boltCircle(2, 89, true, 0, 0, 0)!.pcd, 89);
  assert.equal(boltCircle(360, 2, false, 360, 0, 0)!.points.length, 360);
  for (const n of [1, 2.1, 361, Infinity]) assert.equal(boltCircle(n, 50, false, 0, 0, 0), null);
  assert.equal(boltCircle(4, 0, false, 0, 0, 0), null);
  assert.equal(boltCircle(4, 1, false, NaN, 0, 0), null);
});
test("45 degree half-angle, diameter taper 1:0.5 and all inverses", () => {
  const a = taper(40, 20, 10, null)!;
  close(a.full, 90);
  close(a.ratio, 0.5);
  close(taper(null, 20, 10, 45)!.large, 40);
  close(taper(40, null, 10, 45)!.small, 20);
  close(taper(40, 20, null, 45)!.length, 10);
  close(taper(20, 0, 10, null)!.half, 45);
  assert.equal(taper(20, null, 10, 45)?.small, 0);
  assert.equal(taper(100, null, 86.60254037844388, 30)?.small, 0);
  assert.equal(taper(20, null, 10.000001, 45), null);
  assert.equal(taper(20, -1e-15, 10, null), null);
  for (const angle of [0, 90, -1, NaN, Infinity]) assert.equal(taper(40, 20, null, angle), null);
  assert.equal(taper(20, 20, 5, null), null);
  assert.equal(taper(20, null, 30, 45), null);
  assert.equal(taper(20, 10, 5, 45), null);
  assert.equal(taper(20, null, null, 45), null);
});
