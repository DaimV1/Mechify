import assert from "node:assert/strict";
import test from "node:test";
import {
  drawingLimits,
  parseDimension,
  diameterDifference,
  compareReading,
} from "../src/lib/calculators/measurement.ts";

test("manual signed limits and exact inclusive endpoints", () => {
  assert.equal(parseDimension("−0,1"), -0.1);
  assert.equal(parseDimension("+.2"), 0.2);
  assert.deepEqual(drawingLimits("manual", 0.1, 0, 0.2), [{ min: 0.1, max: 0.3 }]);
  assert.equal(compareReading(0.1, 0.3, 0.2, 0.1), "inside");
  for (const [lo, hi] of [
    [-5, 0],
    [1, 1],
    [1, 0],
    [NaN, 1],
  ])
    assert.equal(drawingLimits("manual", 2, lo, hi), null);
  for (const raw of ["", "2e3", "0.0000001", "3,2.1", "Infinity", "0x01", "1,"])
    assert.ok(Number.isNaN(parseDimension(raw)));
  for (const raw of ["-1", "1.0001"]) assert.ok(Number.isNaN(parseDimension(raw, true)));
  assert.equal(parseDimension("0,001", true), 0.000001);
});

test("H7/g6 and H7/h6 at 25 and verified band boundaries", () => {
  assert.deepEqual(drawingLimits("H7/g6", 25), [
    { min: 25, max: 25.021 },
    { min: 24.98, max: 24.993 },
  ]);
  assert.deepEqual(drawingLimits("H7/h6", 25)?.[1], { min: 24.987, max: 25 });
  assert.deepEqual(drawingLimits("g6", 25), [{ min: 24.98, max: 24.993 }]);
  assert.deepEqual(drawingLimits("h6", 50), [{ min: 49.984, max: 50 }]);
  assert.equal(drawingLimits("H7", 18)?.[0].max, 18.018);
  assert.equal(drawingLimits("H7", 18.000001)?.[0].max, 18.021001);
  for (const d of [-1, 0, 3150.000001, NaN]) assert.equal(drawingLimits("H7", d), null);
});

test("U interval touching limits from either side", () => {
  for (const [reading, u, status] of [
    [25, 0, "inside"],
    [25.021, 0, "inside"],
    [25.018, 0.003, "inside"],
    [25.018, 0.003001, "inconclusive"],
    [25.022, 0.001, "inconclusive"],
    [24.999, 0.001, "inconclusive"],
    [24.999, 0.000999, "outside"],
    [25.022, 0.000999, "outside"],
  ] as const) {
    assert.equal(compareReading(25, 25.021, reading, u), status);
  }
  assert.deepEqual(diameterDifference(25.018, 24.99, 0.002, 0.003), {
    value: 0.028,
    min: 0.023,
    max: 0.033,
  });
  assert.deepEqual(diameterDifference(25, 25.001, 0.001, 0), {
    value: -0.001,
    min: -0.002,
    max: 0,
  });
});

test("single and paired limits use the same verified entries and skip disputed or extrapolated cells", () => {
  assert.deepEqual(drawingLimits("H7", 3), [{ min: 3, max: 3.01 }]);
  assert.deepEqual(drawingLimits("JS7", 25), [{ min: 24.9895, max: 25.0105 }]);
  assert.deepEqual(drawingLimits("H11/c11", 45), [
    { min: 45, max: 45.16 },
    { min: 44.71, max: 44.87 },
  ]);
  for (const [mode, d] of [
    ["p6", 3],
    ["H7/p6", 3],
    ["K7", 51],
    ["N7", 3],
    ["H7/g6", 500.000001],
    ["G7", 501],
    ["F8", 600],
    ["unknown", 25],
  ] as const) {
    assert.equal(drawingLimits(mode, d), null);
  }
  assert.deepEqual(drawingLimits("H7/h6", 3150), [
    { min: 3150, max: 3150.21 },
    { min: 3149.865, max: 3150 },
  ]);
});

test("extended fundamental deviations are tabulated for each diameter step through 500 mm", () => {
  for (const [d, lowerD, upperD, lowerF, upperF, lowerG, upperG] of [
    [80, -174, -100, -60, -30, -29, -10],
    [120, -207, -120, -71, -36, -34, -12],
    [180, -245, -145, -83, -43, -39, -14],
    [250, -285, -170, -96, -50, -44, -15],
    [315, -320, -190, -108, -56, -49, -17],
    [400, -350, -210, -119, -62, -54, -18],
    [500, -385, -230, -131, -68, -60, -20],
  ]) {
    const range = (lo: number, hi: number) => [{ min: d + lo / 1000, max: d + hi / 1000 }];
    assert.deepEqual(drawingLimits("d9", d), range(lowerD, upperD));
    assert.deepEqual(drawingLimits("f7", d), range(lowerF, upperF));
    assert.deepEqual(drawingLimits("g6", d), range(lowerG, upperG));
    assert.deepEqual(drawingLimits("G7", d)?.[0].min, d - upperG / 1000);
    assert.deepEqual(drawingLimits("F8", d)?.[0].min, d - upperF / 1000);
  }
  assert.deepEqual(drawingLimits("H9/d9", 60)?.[1], { min: 59.826, max: 59.9 });
  assert.deepEqual(drawingLimits("H8/f7", 200)?.[1], { min: 199.904, max: 199.95 });
});
