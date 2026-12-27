import { test } from "node:test";
import assert from "node:assert/strict";
import { assemblyHead } from "../src/lib/calculators/assembly.ts";

test("M8 socket and external hex heads need different tools and head space", () => {
  assert.deepEqual(assemblyHead("4762", "8"), { tool: 6, height: 8, diameter: 13 });
  assert.deepEqual(assemblyHead("4017", "8"), { tool: 13, height: 5.45, diameter: null });
});

test("ISO 4017 grade A uses ISO spanners and unrounded maximum heights", () => {
  assert.equal(assemblyHead("4017", "10")?.tool, 16);
  assert.equal(assemblyHead("4017", "12")?.tool, 18);
  assert.equal(assemblyHead("4017", "20")?.height, 12.715);
  assert.equal(assemblyHead("4762", "24"), null);
  assert.equal(assemblyHead("4017", "4")?.height, 2.925);
  assert.equal(assemblyHead("933", "10"), null);
  assert.equal(assemblyHead("4762", "7"), null);
  assert.equal(assemblyHead("4762", "8.5"), null);
});
