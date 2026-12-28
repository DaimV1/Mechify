import { test } from "node:test";
import assert from "node:assert/strict";
import { transmissionPower, ratioResult } from "../src/lib/calculators/drive.ts";
import { beamScreen, strokeFlow } from "../src/lib/calculators/design-tools.ts";
import {
  springTravel,
  thermalClearance,
  evaluateAdvanced,
} from "../src/lib/calculators/advanced-tools.ts";

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8, String(actual) + " vs " + expected);
}

test("single-stage power balance, 25 rev/s and 10 Nm", () => {
  const base = { speed: "1500", torque: "10", ratio: "5", efficiency: "90" };
  assert.deepEqual(ratioResult(base), { speed: 300, torque: 45 });
  const power = transmissionPower(base);
  close(power.input, 1.570796327);
  close(power.output, 1.413716694);
  close(power.loss, 0.157079633);
  assert.throws(() => ratioResult({ ...base, efficiency: "0" }));
  assert.equal(transmissionPower({ ...base, efficiency: "100" }).loss, 0);
});

test("differential expansion tracks limiting endpoint and contact", () => {
  const t = thermalClearance;
  assert.equal(t(1000, 12, 0, 20, 20, 20.2, 0.0024)?.remaining, 0);
  assert.ok(t(1000, 12, 0, 20, 20, 20.2, 0.002401)!.remaining > 0);
  assert.deepEqual(t(1000, 11.7, 2.4, 20, 20, 21, 0.0093), { critical: 21, remaining: 0 });
  assert.deepEqual(t(1000, 12, 16, 20, -30, 80, 0.7)?.critical, -30);
  close(t(1000, 12, 16, 20, -30, 80, 0.7)!.remaining, 0.5);
  close(t(1000, 16, 12, 20, -30, 80, 0.2)!.remaining, -0.04);
  assert.equal(t(1000, 12, 16, 30, -10, 20, 0.7), null);
  assert.equal(t(1000, 12, 16, 10, -274, 20, 0.7), null);
});

test("spring block at 30 mm compressed height and 10 coils", () => {
  assert.equal(springTravel(3, 10, 8, 10, 40)?.blocked, true);
  assert.deepEqual(springTravel(3, 7, 8, 10, 40), { solid: 30, remaining: 3, blocked: false });
  assert.equal(springTravel(3, 10, 8, 7, 40), null);
});

test("air volume ignores rod for extension only", () => {
  const x = strokeFlow(40, NaN, false, 100, 1.013, "time", 1)!;
  close(x.chamberFlow, 7.539822369);
  close(x.flow, 15.079644737);
  close(x.litres, 0.251327412);
  const back = strokeFlow(40, 20, true, 100, 1.013, "speed", x.flow * 0.75)!;
  close(back.speed, 100);
  close(back.time, 1);
  assert.equal(strokeFlow(40, NaN, true, 100, 1.013, "time", 1), null);
});

test("distributed self weight uses a different influence factor than a centre load", () => {
  const x = beamScreen(1000, 210000, 0.1, 1000, 1e6, 10)!;
  close(x.weight, 98.0665);
  close(x.maxLoad, 946.7084375);
  close(x.deflection, 0.09920634920635 + (5 * 0.0980665 * 1000 ** 4) / (384 * 210000 * 1e6));
  close(beamScreen(1000, 210000, 0.1, x.maxLoad, 1e6, 10)!.deflection, 0.1);
  assert.equal(beamScreen(1000, 210000, 0.1, 1000, 1e6, -1), null);
});

test("continuous and accelerating work points are distinct", () => {
  const r = evaluateAdvanced("conveyor", "motor", {
    payload: "50",
    belt: "20",
    acceleration: ".5",
    resistance: "80",
    speed: ".5",
    diameter: "100",
    efficiency: "85",
  }).result!;
  close(r.motor, 0.067647059);
  close(r.runningMotor, 0.047058824);
  close(r.runningTorque, 4);
  close(r.torque, 5.75);
});

test("weld length is per weld and the count must be an integer", () => {
  const w = { load: "12", throat: "4", welds: "2", length: "100", shear: "15" };
  close(evaluateAdvanced("weld", "shear", w).result!.shear, 15);
  close(evaluateAdvanced("weld", "length", w).result!.length, 100);
  close(evaluateAdvanced("weld", "throat", w).result!.throat, 4);
  assert.equal(evaluateAdvanced("weld", "shear", { ...w, welds: "1.5" }).errors?.welds, "integer");
});
