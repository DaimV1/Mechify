import { test } from "node:test";
import assert from "node:assert/strict";
import { identifyThread } from "../src/lib/calculators/thread-id.ts";

test("metric thread pitch changes the recommended cutting drill", () => {
  assert.equal(identifyThread(7.92, 1.25, "mm", "straight")?.[0].drill, 6.8);
  assert.equal(identifyThread(7.92, 1, "mm", "straight")?.[0].drill, 7);
  assert.equal(identifyThread(10, 1.25, "mm", "straight")?.[0].drill, 8.8);
});

test("19 TPI is shared by G and R quarter-inch pipe threads", () => {
  assert.deepEqual(
    identifyThread(13.16, 19, "tpi", "unknown")?.map((row) => row.name),
    ["G 1/4", "R 1/4"],
  );
  assert.deepEqual(
    identifyThread(13.16, 1.337, "mm", "straight")?.map((row) => row.family),
    ["BSPP"],
  );
  assert.deepEqual(
    identifyThread(13.54, 18, "tpi", "taper")?.map((row) => row.family),
    ["NPT"],
  );
});
test("14 TPI tapered pipe at half inch cannot distinguish BSPT from NPT", () => {
  const results = identifyThread(21, 14, "tpi", "taper");
  assert.deepEqual(
    results?.map((row) => row.family),
    ["BSPT", "NPT"],
  );
  assert.ok(results?.every((row) => row.drill === undefined));
});
test("unified drills convert inch sizes, preserve nearby candidates", () => {
  const row = identifyThread(6.35, 20, "tpi", "straight")?.find((row) => row.family === "UNC");
  assert.ok(row?.drill && Math.abs(row.drill - 5.1054) < 1e-8);
  assert.equal(identifyThread(6.35, 28, "tpi", "straight")?.[0].family, "UNF");
  assert.equal(identifyThread(12.7, 1.27, "mm", "straight")?.[0].name, "1/2-20 UNF");
});
test("search windows include endpoints and reject invalid inputs", () => {
  assert.equal(identifyThread(8.4, 1.275, "mm", "straight")?.length, 1);
  assert.deepEqual(identifyThread(8.401, 1.25, "mm", "straight"), []);
  assert.deepEqual(identifyThread(8, 1.276, "mm", "straight"), []);
  assert.deepEqual(identifyThread(8, 1.25, "mm", "taper"), []);
  assert.deepEqual(identifyThread(100, 5, "mm", "unknown"), []);
  for (const n of [0, -1, NaN, Infinity]) {
    assert.equal(identifyThread(n, 1, "mm", "straight"), null);
    assert.equal(identifyThread(8, n, "tpi", "unknown"), null);
  }
  assert.equal(identifyThread(8, 1, "", "straight"), null);
  assert.equal(identifyThread(8, 1, "mm", "bad"), null);
});
