import { test } from "node:test";
import assert from "node:assert/strict";
import { computeOringGroove } from "../src/lib/calculators/oring.ts";
import { boltCircle } from "../src/lib/calculators/machining.ts";
import { THREAD_CATALOG } from "../src/lib/calculators/thread-id.ts";
import { catalogMass } from "../src/lib/calculators/design-tools.ts";
test("Radial clearance changes cut depth without changing the closed area", () => {
  const r = computeOringGroove(3.55, 20, 1.4, 0.1)!;
  assert.ok(Math.abs(r.height - 2.84) < 1e-10);
  assert.ok(Math.abs(r.depth - 2.74) < 1e-10);
  assert.ok(Math.abs(r.fillPercent - (100 * Math.PI * 3.55 ** 2) / 4 / (2.84 * 4.97)) < 1e-10);
  assert.equal(computeOringGroove(1.8, 20, 1.4, 1.44), null);
  assert.equal(computeOringGroove(7, 20, 1.4, 5.6), null);
  for (const bad of [-1, 2.84, 3, Infinity, NaN])
    assert.equal(computeOringGroove(3.55, 20, 1.4, bad), null);
});
test("Catalogue mass uses metres and quantity in both directions", () => {
  assert.equal(catalogMass(6, 3, false, 1500)?.kg, 27);
  assert.equal(catalogMass(6, 3, true, 27)?.length, 1500);
  assert.equal(catalogMass(0, 3, true, 27), null);
});
test("UNC exact inch conversion and wrapped pattern", () => {
  assert.equal(THREAD_CATALOG.find((x) => x.name === "3/8-16 UNC")?.od, 9.525);
  assert.deepEqual(
    boltCircle(4, 100, false, 350, 0, 0)?.points.map((p) => p.angle),
    [350, 80, 170, 260],
  );
});
