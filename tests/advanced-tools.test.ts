import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advancedModels,
  evaluateAdvanced,
  fieldKeys,
} from "../src/lib/calculators/advanced-tools.ts";

function check(
  id: string,
  mode: string,
  data: Record<string, string>,
  expected: Record<string, number>,
) {
  const { result } = evaluateAdvanced(id, mode, data);
  assert.ok(result, id + " " + mode);
  for (const [key, n] of Object.entries(expected)) {
    assert.ok(
      Math.abs(result[key] - n) <= Math.max(1, Math.abs(n)) * 1e-8,
      key + " = " + result[key],
    );
  }
}
test("Solid shaft stress reduces to pure bending or pure shear, minimum diameter round trip", () => {
  const id = "combined-shaft";
  check(id, "stress", { bending: "100", torque: "80", diameter: "25" }, { stress: 79.30689326 });
  check(id, "diameter", { bending: "100", torque: "80", stress: "79.30689326" }, { diameter: 25 });
  check(
    id,
    "stress",
    { bending: "0", torque: "50", diameter: "20" },
    { normal: 0, shear: 31.830988618, stress: 55.13288954 },
  );
  check(
    id,
    "stress",
    { bending: "60", torque: "0", diameter: "20" },
    { shear: 0, stress: 76.394372684 },
  );
  assert.equal(
    evaluateAdvanced(id, "diameter", { bending: "0", torque: "0", stress: "100" }).error,
    "singular",
  );
});
test("Close-coiled spring, k=10 N/mm, linear elastic point and Wahl stress", () => {
  const dims = { mean: "20", active: "5", modulus: "81920" };
  check(
    "spring",
    "force",
    { ...dims, wire: "2,5", stroke: "10" },
    { rate: 10, index: 8, force: 100, shear: 385.92981949 },
  );
  check("spring", "stroke", { ...dims, wire: "2.5", force: "100" }, { stroke: 10 });
  check("spring", "wire", { ...dims, stroke: "10", force: "100" }, { wire: 2.5 });
  assert.equal(
    evaluateAdvanced("spring", "force", { ...dims, wire: "10", stroke: "10" }).error,
    "index",
  );
});
test("Weld force is converted from kN and uses total effective throat area", () => {
  check(
    "weld",
    "shear",
    { welds: "1", load: "12", throat: "4", length: "100" },
    { area: 400, shear: 30 },
  );
  check("weld", "throat", { welds: "1", load: "12", shear: "30", length: "100" }, { throat: 4 });
  check("weld", "length", { welds: "1", load: "12", shear: "30", throat: "4" }, { length: 100 });
});
test("Conveyor conserves drum work, separates upstream losses and inverts speed", () => {
  const base = {
    payload: "80",
    belt: "20",
    acceleration: "0.5",
    resistance: "50",
    diameter: "200",
    efficiency: "80",
  };
  check(
    "conveyor",
    "motor",
    { ...base, speed: "2" },
    { force: 100, power: 0.2, motor: 0.25, torque: 10, rpm: 190.9859317 },
  );
  check("conveyor", "speed", { ...base, rpm: "60" }, { speed: 0.62831853 });
  check("conveyor", "rpm", { ...base, speed: "2" }, { rpm: 190.9859317 });
  assert.equal(
    evaluateAdvanced("conveyor", "motor", { ...base, speed: "2", efficiency: "101" }).errors
      ?.efficiency,
    "percent",
  );
});
test("Thermal growth respects signs, differential closing, coefficient units and singular cases", () => {
  const body = { alpha: "12", reference: "8" };
  check(
    "thermal-expansion",
    "growth",
    { ...body, length: "1000", temperature: "50" },
    { growth: 0.6, difference: 0.2, gap: 0.2, final: 1000.6 },
  );
  check(
    "thermal-expansion",
    "length",
    { ...body, growth: "-0.6", temperature: "-50" },
    { length: 1000, difference: -0.2, gap: 0 },
  );
  check(
    "thermal-expansion",
    "temperature",
    { ...body, growth: "0.6", length: "1000" },
    { temperature: 50 },
  );
  assert.equal(
    evaluateAdvanced("thermal-expansion", "length", { ...body, growth: "0", temperature: "0" })
      .error,
    "singular",
  );
  assert.equal(
    evaluateAdvanced("thermal-expansion", "length", { ...body, growth: "-1", temperature: "10" })
      .error,
    "length",
  );
});
test("All targets work with design limits and reject malformed URLs or missing fields", () => {
  for (const [id, m] of Object.entries(advancedModels)) {
    assert.equal(evaluateAdvanced(id, "constructor", {}).error, "mode");
    for (const target of m.targets) {
      const { inputs, outputs } = fieldKeys(id, target);
      const raw = Object.fromEntries(inputs.map((k) => [k, String(m.fields[k][3])]));
      if (
        (id === "weld" && target !== "shear") ||
        (id === "combined-shaft" && target === "diameter")
      ) {
        assert.equal(evaluateAdvanced(id, target, raw).result, undefined);
        raw[id === "weld" ? "shear" : "stress"] = "50";
      }
      const { result } = evaluateAdvanced(id, target, raw);
      assert.ok(result);
      for (const k of outputs) assert.ok(Number.isFinite(result[k]));
      for (const k of inputs)
        for (const bad of ["", "0x10", "1e-400", "NaN", "1.2.3", "1,5mm"]) {
          assert.ok(evaluateAdvanced(id, target, { ...raw, [k]: bad }).errors?.[k]);
        }
    }
  }
});
