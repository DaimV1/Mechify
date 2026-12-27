import { test } from "node:test";
import assert from "node:assert/strict";
import { roughness } from "../src/lib/calculators/roughness.ts";

test("63 microinches slightly exceeds 1.6 micrometres", () => {
  const result = roughness("Ra", "um", 1.6, 63, "uin")!;
  assert.equal(result.above, true);
  assert.ok(Math.abs(result.convertedMeasurement! - 1.6002) < 1e-14);
  assert.equal(roughness("Ra", "uin", 63, 1.6, "um")?.above, false);
});

test("exact equality and neighbouring readings in both directions", () => {
  for (const [um, uin] of [
    [1.6002, 63],
    [0.000127, 0.005],
    [253999.999873, 9999999.995],
  ]) {
    assert.equal(roughness("Rz", "um", um, uin, "uin")?.above, false);
    assert.equal(roughness("Ra", "uin", uin, um, "um")?.above, false);
    assert.equal(
      roughness("Rz", "um", um, Number((uin + 0.000001).toFixed(6)), "uin")?.above,
      true,
    );
    assert.equal(
      roughness("Ra", "uin", uin, Number((um + 0.000001).toFixed(6)), "um")?.above,
      true,
    );
  }
  assert.equal(roughness("Rz", "uin", 100, 0, "um")?.above, false);
  assert.equal(roughness("Ra", "um", 1.6, null, "uin")?.above, null);
  assert.equal(roughness("Ra", "um", 1.6, 4, "mm"), null);
});
