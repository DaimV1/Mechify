import { test } from "node:test";
import assert from "node:assert/strict";
import {
  stack,
  sectionArea,
  material,
  threads,
  countersink,
  boxInertia,
  profiles,
  beamScreen,
  strokeFlow,
} from "../src/lib/calculators/design-tools.ts";

function close(actual: number, expected: number) {
  assert.ok(
    Math.abs(actual - expected) < 1e-8 * Math.max(1, Math.abs(expected)),
    actual + " ≠ " + expected,
  );
}
test("linear stack: worst case, independent RSS, remaining tolerance", () => {
  const chain = [
    { size: 20, tolerance: 0.3 },
    { size: -19.5, tolerance: 0.4 },
  ];
  const a = stack(chain)!;
  close(a.rss, 0.5);
  close(a.min, -0.2);
  close(a.max, 1.2);
  close(stack(chain, 0.45)!.last, 0.15);
  assert.equal(stack(chain, 0.29), null);
  assert.equal(
    stack([
      { size: 1, tolerance: 0 },
      { size: 1, tolerance: -1 },
    ]),
    null,
  );
});
test("steel plate mass, inverse length, tube areas, impossible walls", () => {
  const a = sectionArea("plate", 100, 10, 0)!;
  close(material(a, 7850, 2, false, 1000)!.kg, 15.7);
  close(material(a, 7850, 2, true, 15.7)!.length, 1000);
  close(sectionArea("tube", 100, 0, 10)!, Math.PI * 900);
  close(sectionArea("box", 50, 60, 5)!, 1000);
  assert.equal(sectionArea("box", 50, 60, 25), null);
  assert.equal(material(a, 7850, 1.5, true, 15.7), null);
});
test("M8 catalogue and conical geometry", () => {
  assert.deepEqual(
    threads.find((r) => r[0] === 8),
    [8, 1.25, 6.8, 9],
  );
  close(countersink(9, 16, 90)!, 3.5);
  assert.equal(countersink(9, 8, 90), null);
  assert.equal(countersink(9, 16, 180), null);
});
test("simply supported midspan load and strong axis units", () => {
  close(boxInertia(50, 100, 4)!, (50 * 100 ** 3 - 42 * 92 ** 3) / 12);
  assert.equal(boxInertia(50, 100, 25), null);
  close(beamScreen(1000, 210000, 0.1, 1000, 1e6)!.deflection, 0.099206349);
  close(beamScreen(1000, 210000, 0.1, 1000, 1e6)!.maxLoad, 1008);
  close(profiles.HEA[0].i, 3490000);
  close(profiles.IPE[0].i, 801400);
});
test("cylinder swept volume at 1.013 bar absolute reference", () => {
  const out = strokeFlow(50, 20, false, 200, 6, "flow", 250)!;
  const back = strokeFlow(50, 20, true, 200, 6, "time", 0.8)!;
  close(out.flow, (((Math.PI * 25 ** 2 * 250 * 60) / 1e6) * 7.013) / 1.013);
  close(back.flow / out.flow, 0.84);
  close(strokeFlow(50, 20, true, 200, 6, "speed", back.flow)!.speed, 250);
  assert.equal(strokeFlow(50, 50, true, 200, 6, "speed", 100), null);
  assert.equal(strokeFlow(50, 20, true, 200, 6, "speed", 0), null);
});

test("decimal stack preserves exact closure and the sign of very small gaps", () => {
  const terms = [
    { size: 0.3, tolerance: 0.1 },
    { size: -0.1, tolerance: 0.2 },
    { size: -0.2, tolerance: 0 },
  ];
  assert.equal(stack(terms)!.nominal, 0);
  assert.equal(stack(terms)!.worst, 0.3);
  assert.equal(stack(terms, 0.3)!.last, 0);
  assert.equal(stack(terms, 0.2999999999999999), null);
  assert.equal(stack(terms, 0.3000000000000001)!.last, 1e-16);
  terms.push({ size: -1e-12, tolerance: 0 });
  assert.equal(stack(terms)!.nominal, -1e-12);
  terms[0].size = 0.6;
  assert.equal(stack(terms)!.min, -1e-12);
});
