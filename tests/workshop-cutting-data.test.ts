import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WORKSHOP_CUTTING_DATA,
  DRILL_TOOLS,
  supportsDiameter,
  workshopCatalogFeed,
  spindleInput,
} from "../src/lib/calculators/workshop-cutting-data.ts";

test("drill manufacturer feed uses the selected material and exact published diameter band", () => {
  const [unalloyed, lowAlloy] = WORKSHOP_CUTTING_DATA.drill.materials;
  assert.equal(workshopCatalogFeed(unalloyed, 25), 0.34);
  assert.equal(workshopCatalogFeed(lowAlloy, 25), 0.36);
  assert.equal(workshopCatalogFeed(lowAlloy, 10), 0.18);
  assert.equal(workshopCatalogFeed(lowAlloy, 11.99), 0.18);
  assert.equal(workshopCatalogFeed(lowAlloy, 11.995), null);
  assert.equal(workshopCatalogFeed(lowAlloy, 12), 0.2);
  assert.equal(workshopCatalogFeed(lowAlloy, 33), 0.4);
  assert.equal(workshopCatalogFeed(lowAlloy, 33.01), null);
  assert.equal(workshopCatalogFeed(null, 10), null);
});

test("milling and turning use their own manufacturer feed bases", () => {
  assert.equal(workshopCatalogFeed(WORKSHOP_CUTTING_DATA.mill.materials[0], 40), 0.08);
  assert.equal(workshopCatalogFeed(WORKSHOP_CUTTING_DATA.turn.materials[0], 40), 0.14);
  assert.equal(workshopCatalogFeed(null, 40), null);
});

test("spindle inputs respect decimal and magnitude limits of the full calculator", () => {
  assert.equal(spindleInput("0,000001"), 0.000001);
  assert.equal(spindleInput("1000000"), 1e6);
  assert.equal(spindleInput("0.05"), 0.05);
  for (const raw of ["", "0", "-1", "1.2.3", "1000000.1", "0.0000001", "4e2", "Infinity"]) {
    assert.equal(spindleInput(raw), null);
  }
});

test("drill data only covers listed sizes and workpiece conditions", () => {
  const { hss, hsco, carbide, corodrill } = DRILL_TOOLS;
  for (const [tool, valid, invalid] of [
    [hss, [6.8], [6.799, 6.801]],
    [hsco, [6.8], [6.7, 6.9]],
    [corodrill, [10, 33], [6.8, 9.99, 33.01]],
    [carbide, [3, 4.65, 5.55, 6.8, 9.25, 9.92, 10], [2.9, 3.01, 6.85, 10.1]],
  ] as const) {
    for (const d of valid) assert.ok(supportsDiameter(tool, d));
    for (const d of [...invalid, NaN, Infinity]) assert.ok(!supportsDiameter(tool, d));
  }
  assert.deepEqual(
    hss.materials.map((r) => [r.min, r.max]),
    [[25, 30]],
  );
  assert.deepEqual(
    hsco.materials.map((r) => [r.min, r.max]),
    [
      [30, 40],
      [10, 14],
    ],
  );
  assert.deepEqual(
    carbide.materials.map((r) => [r.code, r.start]),
    [
      ["C45 (1.0503)", 110],
      ["1.4301", 45],
    ],
  );
  for (const tool of [hss, hsco, carbide]) {
    for (const row of tool.materials) assert.equal(workshopCatalogFeed(row, 6.8), null);
  }
});
