import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WORKSHOP_CUTTING_DATA,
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
