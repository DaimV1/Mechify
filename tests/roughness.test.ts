import { test } from "node:test";
import assert from "node:assert/strict";
import { roughness, roughnessInput } from "../src/lib/calculators/roughness.ts";

test("roughness converts units without changing parameter or rounding the comparison", () => {
  const ra = roughness("Ra", "um", 1.6, 1.600001)!;
  assert.ok(Math.abs(ra.convertedLimit - 62.9921259843) < 1e-9);
  assert.equal(ra.above, true);
  const rz = roughness("Rz", "uin", 100, 100)!;
  assert.equal(rz.convertedMeasurement, 2.54);
  assert.equal(rz.above, false);
  assert.equal(roughness("Ra", "um", 1, 0)?.above, false);
  assert.equal(roughness("Ra", "um", 1, null)?.above, null);
});
test("roughness rejects ambiguous or invalid inputs", () => {
  assert.equal(roughnessInput(" 1,6 "), 1.6);
  for (const raw of ["", "-2", "1.2,3", "0x10", "1e2", "0.0000001"])
    assert.ok(Number.isNaN(roughnessInput(raw)));
  for (const n of [NaN, Infinity, -1]) {
    assert.equal(roughness("Ra", "uin", n, 0), null);
    assert.equal(roughness("Ra", "um", 1, n), null);
  }
  assert.equal(roughness("Ra", "um", 0, 0), null);
  assert.equal(roughness("Rt", "um", 1, 1), null);
  assert.equal(roughness("Ra", "mm", 1, 1), null);
});
