import { test } from "node:test";
import assert from "node:assert/strict";
import { targets, solve, inputsFor } from "../src/lib/calculators/inverse.ts";
import { sizeMotor } from "../src/lib/toolkit/motor.ts";
test("inverse reference cases", () => {
  const check = (name: string, i: number, v: number[], expected: number) => {
    const result = solve(targets[name][i], v.map(String));
    assert.ok(result !== null && Math.abs(result - expected) < 1e-6 * Math.max(expected, 1), name);
  };
  check("motor", 0, [0.15, 1, 80, 1.2], 100);
  check("ratio", 1, [45, 5, 90], 10);
  check("shaft", 0, [25, 50], 153.398079);
  check("bolt", 0, [10, 10, 0.2, 2, 25], 20);
  check("bolt", 1, [10, 20, 0.2, 2, 25], 10);
  check("life", 0, [5, 16666.66667, 1000], 50);
  check("life", 2, [5, 16666.66667, 1000], 39.7164117);
  check("buckling", 0, [20726.169, 210000, 1000], 10000);
  check("beam", 0, [0.1, 210000, 1e6, 1000, 500], 1008);
  check("beam", 6, [0.1, 210000, 1e6, 1000], 0.168);
  assert.equal(solve(targets.bolt[0], ["10", "10", "0.2", "2", "19"]), null);
  assert.equal(solve(targets.shaft[1], ["10", "10", "20"]), null);
});
test("all inverse defaults are solvable, missing inputs fail", () => {
  for (const mode of Object.values(targets).flat()) {
    const values = inputsFor(mode).map(({ field }) => String(field[3]));
    assert.ok(solve(mode, values), mode[0]);
    values[0] = "";
    assert.equal(solve(mode, values), null);
  }
  const motor = { mass_kg: 50, D_m: 0.1, v_ms: 1, duty: "band" as const, eta: 0.8, fb: 1, mu: 0.1 };
  assert.equal(sizeMotor({ ...motor, duty: "hijsen", mass_kg: 1e308, v_ms: 5 }), null);
  assert.equal(sizeMotor({ ...motor, mu: -0.1 }), null);
  assert.equal(sizeMotor({ ...motor, rollerMass_kg: -4 }), null);
});

test("service factor cannot reduce required motor power or inflate inverse capacity", () => {
  const motor = { mass_kg: 100, D_m: 0.2, v_ms: 1, duty: "hijsen" as const, eta: 0.9, fb: 1, mu: 0 };
  for (const fb of [0.1, 0.99999]) {
    assert.equal(sizeMotor({ ...motor, fb }), null);
    for (const mode of targets.motor) assert.equal(solve(mode, ["1", "1", "90", String(fb)]), null);
  }
  const r = sizeMotor(motor);
  assert.ok(r);
  assert.equal(r.P_motor_W, 1090);
  assert.equal(r.iecKw, 1.1);
  assert.equal(solve(targets.motor[0], ["1", "1", "90", "1"]), 900);
  assert.equal(solve(targets.motor[1], ["1", "900", "90", "1"]), 1);
  assert.equal(sizeMotor({ ...motor, a_ms2: -1 }), null);
  assert.equal(sizeMotor({ ...motor, duty: "helling", alpha_deg: 91 }), null);
});

test("inverse bolt modes enforce assembly and service limits independently", () => {
  assert.equal(solve(targets.bolt[0], ["25", "5", "0.2", "11", "37.12"]), null);
  assert.equal(solve(targets.bolt[1], ["5", "40", "0.2", "11", "37.12"]), null);
  assert.equal(solve(targets.bolt[0], ["25", "15", "1", "0", "37.12"]), null);
});
