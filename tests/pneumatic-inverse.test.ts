import { test } from "node:test";
import assert from "node:assert/strict";
import { cylinderPressure, cylinderSelection } from "../src/lib/calculators/pneumatic.ts";
test("size with losses and rod displacement", () => {
  assert.equal(cylinderSelection(450, 6, 1, false)?.bore, 32);
  assert.equal(cylinderSelection(450, 6, 0.9, false)?.bore, 40);
  assert.equal(cylinderSelection(900, 6, 0.9, true)?.bore, 63);
  assert.equal(cylinderSelection(900, 6, 0.9, false)?.bore, 50);
  assert.equal(cylinderSelection(1e8, 6, 0.9, false), null);
});
test("pressure inversion and boundaries", () => {
  assert.ok(Math.abs(cylinderPressure(450, 32, 12, 0.9, false)! - 6.217) < 0.001);
  assert.ok(Math.abs(cylinderPressure(890.6415, 50, 20, 0.9, true)! - 6) < 0.0001);
  assert.equal(cylinderPressure(1, 20, 20, 0.8, true), null);
  assert.equal(cylinderPressure(1, 32, 20, 0, true), null);
});
