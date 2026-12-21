import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cylinderSelection,
  cylinderPressure,
  minimumCylinderBore,
} from "../src/lib/calculators/pneumatic.ts";

test("both loads must fit one bore and rod, with the controlling area selected", () => {
  // At 6 bar, η .9, Ø40/16 gives 678.58 N out but only 570.01 N in.
  const selected = cylinderSelection(450, 6, 0.9, false, 600);
  assert.equal(selected?.bore, 50);
  assert.equal(selected?.rod, 20);
  assert.ok(Math.abs(selected!.lower - Math.sqrt((4 * 600) / (Math.PI * 0.54) + 400)) < 1e-10);
  assert.equal(cylinderSelection(700, 6, 0.9, false, 100)?.bore, 50);
  for (const invalid of [-1, 0, Infinity, NaN, 1e8])
    assert.equal(cylinderSelection(450, 6, 0.9, false, invalid), null);
});

test("independent SI round trip for non-series and stock cylinders in each direction", () => {
  for (const [bore, rod] of [
    [36, 12],
    [50, 20],
    [63, 25],
  ]) {
    for (const retract of [false, true]) {
      const area = (Math.PI / 4) * ((bore / 1000) ** 2 - (retract ? (rod / 1000) ** 2 : 0));
      const force = area * 600000 * 0.9;
      assert.ok(Math.abs(cylinderPressure(force, bore, rod, 0.9, retract)! - 6) < 1e-12);
    }
  }
});

test("continuous bore stays independent of comparison rod and stock size", () => {
  const ideal = Math.sqrt((4 * 450) / (Math.PI * 600000 * 0.9)) * 1000;
  assert.ok(Math.abs(minimumCylinderBore(450, 6, 0.9, 16, false)! - ideal) < 1e-12);
  assert.equal(cylinderSelection(450, 6, 0.9, false)?.bore, 40);
  assert.ok(Math.abs(cylinderPressure(450, 32, 12, 0.9, false)! - 6.216989964527161) < 1e-12);
  assert.ok(Math.abs(minimumCylinderBore(450, 6, 0.9, 35, true)! - Math.hypot(ideal, 35)) < 1e-12);
  assert.equal(cylinderSelection(450, 6, 0.9, true)?.rod, 16);
  for (const bad of [0, -1, NaN, Infinity])
    assert.equal(minimumCylinderBore(450, 6, 0.9, bad, true), null);
});
