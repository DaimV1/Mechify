import { computeBeam } from "./beam.ts";
type Field = [string, string, string, number, number?, number?];
const fields: Record<string, Field> = {
  n1: ["Ingaand toerental", "Input speed", "rpm", 1500],
  n2: ["Uitgaand toerental", "Output speed", "rpm", 300],
  i: ["Verhouding", "Ratio", "", 5],
  torque: ["Uitgaand koppel", "Output torque", "N·m", 45],
  eta: ["Rendement", "Efficiency", "%", 90, 0, 100],
  power: ["Motorvermogen", "Motor power", "kW", 0.15],
  speed: ["Snelheid", "Speed", "m/s", 1],
  traction: ["Trekkracht", "Traction", "N", 100],
  factor: ["Bedrijfsfactor", "Service factor", "", 1.2],
  E: ["Elasticiteitsmodulus", "Young’s modulus", "MPa", 210000],
  I: ["Traagheidsmoment (buigas)", "Second moment (bending axis)", "mm⁴", 1000000],
  weak: ["Kleinste traagheidsmoment", "Least second moment", "mm⁴", 10000],
  effective: ["Effectieve kniklengte", "Effective length", "mm", 1000],
  critical: ["Kritieke Eulerkracht", "Critical Euler load", "N", 20000],
  L: ["Lengte", "Length", "mm", 1000],
  delta: ["Doorbuigingsgrens", "Deflection limit", "mm", 0.1],
  offset: ["Lastpositie vanaf links", "Load position from left", "mm", 500],
  line: ["Lijnlast", "Line load", "N/mm", 1],
  bore: ["Binnendiameter", "Inside diameter", "mm", 10],
  preload: ["Voorspanning", "Preload", "kN", 20],
  load: ["Puntlast", "Point load", "N", 1000],
  D: ["Buitendiameter", "Outside diameter", "mm", 25],
  tau: ["Toelaatbare schuifspanning", "Allowable shear stress", "MPa", 50],
  C: ["Dynamisch draaggetal", "Dynamic rating", "kN", 50],
  P: ["Equivalente belasting", "Equivalent load", "kN", 5],
  hours: ["Basislevensduur L10h", "Basic rating life L10h", "h", 10000],
  rpm: ["Toerental", "Speed", "rpm", 1000],
  residual: ["Vereiste restklemkracht", "Required residual clamp force", "kN", 10],
  loss: ["Zetverlies", "Embedding loss", "kN", 2, -1],
  phi: ["Krachtverhouding Φ", "Load fraction Φ", "", 0.2, -1, 1],
  ext: ["Externe axiale belasting", "External axial load", "kN", 10],
  limit: ["Toelaatbare boutkracht", "Allowable bolt load", "kN", 25],
};
type Mode = [string, string, string, string, string, (...v: number[]) => number];
function beamModes(): Mode[] {
  const modes: Mode[] = [];
  for (const type of ["opgelegd", "uitkraging"] as const) {
    for (const udl of [false, true]) {
      const factor = (E: number, L: number, a: number) => {
        const options = { type, E, L, I: 1 };
        return (
          (udl
            ? computeBeam({ ...options, kind: "verdeeld", w: 1 })
            : computeBeam({ ...options, F: 1, a })
          )?.deflectionMax ?? NaN
        );
      };
      const unit = udl ? "N/mm" : "N",
        position = udl ? "" : " offset";
      const nl =
        (type === "opgelegd" ? "opgelegd" : "uitkraging") + (udl ? ", lijnlast" : ", puntlast");
      const en = (type === "opgelegd" ? "supported" : "cantilever") + (udl ? ", UDL" : ", point");
      modes.push(
        [
          "Max. last · " + nl,
          "Max load · " + en,
          unit,
          "delta E I L" + position,
          "Q = δ I / c",
          (d, e, i, l, a) => (d * i) / factor(e, l, a),
        ],
        [
          "I · " + nl,
          "I · " + en,
          "mm⁴",
          "delta E " + (udl ? "line" : "load") + " L" + position,
          "I = c Q / δ",
          (d, e, f, l, a) => (factor(e, l, a) * f) / d,
        ],
      );
    }
  }
  return modes;
}
export const targets: Record<string, Mode[]> = {
  ratio: [
    ["Verhouding", "Ratio", "", "n1 n2", "i = n₁ / n₂", (n, m) => n / m],
    [
      "Ingaand koppel",
      "Input torque",
      "N·m",
      "torque i eta",
      "T₁ = T₂ / (i × η[%]/100)",
      (t, i, e) => (100 * t) / i / e,
    ],
  ],
  motor: [
    [
      "Beschikbare trekkracht",
      "Available traction",
      "N",
      "power speed eta factor",
      "F [N] = 1000 × P [kW] × (η[%]/100) / (v fᵦ)",
      (p, v, e, f) => (10 * p * e) / v / f,
    ],
    [
      "Snelheid bij vaste kracht",
      "Speed at fixed force",
      "m/s",
      "power traction eta factor",
      "v [m/s] = 1000 × P [kW] × (η[%]/100) / (F fᵦ)",
      (p, t, e, f) => (10 * p * e) / t / f,
    ],
  ],
  shaft: [
    [
      "Max. koppel · massief",
      "Max torque · solid",
      "N·m",
      "D tau",
      "T [N·m] = π D³ τ / (16 × 1000)",
      (d, t) => (Math.PI * d ** 3 * t) / 16000,
    ],
    [
      "Max. koppel · hol",
      "Max torque · hollow",
      "N·m",
      "D bore tau",
      "T [N·m] = π (D⁴ − d⁴) τ / (16 D × 1000)",
      (d, b, t) => (b < d ? (Math.PI * (d ** 4 - b ** 4) * t) / (16000 * d) : NaN),
    ],
  ],
  buckling: [
    [
      "Vereist I",
      "Required I",
      "mm⁴",
      "critical E effective",
      "I = Fcr Lₑ² / (π² E)",
      (f, e, l) => (f * l * l) / (Math.PI ** 2 * e),
    ],
    [
      "Effectieve kniklengte",
      "Effective length",
      "mm",
      "critical E weak",
      "Lₑ = π √(EI / Fcr)",
      (f, e, i) => Math.PI * Math.sqrt((e * i) / f),
    ],
  ],
  beam: beamModes(),
  life: [
    [
      "C · kogel",
      "C · ball",
      "kN",
      "P hours rpm",
      "C = P (60 n L10h / 10⁶)^(1/3)",
      (p, h, n) => p * Math.cbrt((60 * n * h) / 1e6),
    ],
    [
      "P · kogel",
      "P · ball",
      "kN",
      "C hours rpm",
      "P = C / (60 n L10h / 10⁶)^(1/3)",
      (c, h, n) => c / Math.cbrt((60 * n * h) / 1e6),
    ],
    [
      "C · rol",
      "C · roller",
      "kN",
      "P hours rpm",
      "C = P (60 n L10h / 10⁶)^(3/10)",
      (p, h, n) => p * ((60 * n * h) / 1e6) ** 0.3,
    ],
    [
      "P · rol",
      "P · roller",
      "kN",
      "C hours rpm",
      "P = C / (60 n L10h / 10⁶)^(3/10)",
      (c, h, n) => c / ((60 * n * h) / 1e6) ** 0.3,
    ],
  ],
  bolt: [
    [
      "Minimale voorspanning",
      "Minimum preload",
      "kN",
      "residual ext phi loss limit",
      "Fᵥ = Fₖ + (1 − Φ) Fₐ + Fz",
      (k, a, r, z, max) => {
        const preload = k + (1 - r) * a + z;
        return Math.max(preload, k + a) > max ? NaN : preload;
      },
    ],
    [
      "Maximale axiale last",
      "Maximum axial load",
      "kN",
      "residual preload phi loss limit",
      "min((Fᵥ − Fz − Fₖ)/(1 − Φ), (Flim − Fᵥ + Fz)/Φ)",
      (k, v, r, z, m) => {
        if (v > m || v - z < k) return NaN;
        return Math.min(
          r === 1 ? Infinity : (v - z - k) / (1 - r),
          r === 0 ? Infinity : (m - v + z) / r,
        );
      },
    ],
  ],
};
export function inputsFor(mode: Mode) {
  return mode[3].split(" ").map((key) => ({ key, field: fields[key] }));
}
export function solve(mode: Mode, values: string[]) {
  const inputs = inputsFor(mode);
  const nums = values.map((v) =>
    /^[+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(v.trim())
      ? Number(v.replace(",", "."))
      : NaN,
  );
  if (
    nums.length !== inputs.length ||
    nums.some(
      (n, i) =>
        !Number.isFinite(n) ||
        n < 0 ||
        (inputs[i].key === "factor" && n < 1) ||
        n <= (inputs[i].field[4] ?? 0) ||
        n > (inputs[i].field[5] ?? Infinity),
    )
  )
    return null;
  const result = mode[5](...nums);
  return Number.isFinite(result) && result > 0 ? result : null;
}
