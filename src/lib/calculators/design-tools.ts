// Inputs in mm, N and s unless a unit is part of the variable name.
const positive = (...values: number[]) => values.every((x) => Number.isFinite(x) && x > 0);

// Align the decimal representations before adding so cancellation is exact,
// without discarding tiny genuine gaps or overruns via an absolute epsilon.
function decimalSum(values: number[]) {
  const parts = values.map((value) => {
    const [mantissa, exponent = "0"] = String(value).split("e");
    const [whole, fraction = ""] = mantissa.split(".");
    return { coefficient: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
  });
  const power = Math.min(...parts.map((part) => part.power));
  const sum = parts.reduce(
    (total, part) => total + part.coefficient * 10n ** BigInt(part.power - power),
    0n,
  );
  return Number(`${sum}e${power}`);
}

export function stack(terms: { size: number; tolerance: number }[], budget?: number) {
  if (
    terms.length < 2 ||
    terms.some(
      ({ size, tolerance }) =>
        !Number.isFinite(size) || !Number.isFinite(tolerance) || tolerance < 0,
    )
  )
    return null;
  if (budget !== undefined && !Number.isFinite(budget)) return null;
  const sizes = terms.map((term) => term.size);
  const tolerances = terms.map((term) => term.tolerance);
  const nominal = decimalSum(sizes);
  const last =
    budget === undefined
      ? tolerances[tolerances.length - 1]
      : decimalSum([budget, ...tolerances.slice(0, -1).map((value) => -value)]);
  if (last < 0) return null;
  const limits = budget === undefined ? tolerances : [budget];
  const worst = budget ?? decimalSum(limits);
  const min = decimalSum([...sizes, ...limits.map((value) => -value)]);
  const max = decimalSum([...sizes, ...limits]);
  if (![nominal, worst, min, max].every(Number.isFinite)) return null;
  const rss = Math.hypot(...terms.slice(0, -1).map((t) => t.tolerance), last);
  return { nominal, worst, rss, last, min, max };
}

export function sectionArea(shape: string, b: number, h: number, t: number) {
  if (!positive(b)) return null;
  if (shape === "round") return (Math.PI * b * b) / 4;
  if (shape === "tube") return positive(t) && 2 * t < b ? Math.PI * t * (b - t) : null;
  if (!positive(h)) return null;
  if (shape === "plate") return b * h;
  if (shape === "box" && positive(t) && 2 * t < Math.min(b, h)) return 2 * t * (b + h - 2 * t);
  return null;
}

export function material(
  area: number,
  rho: number,
  quantity: number,
  byMass: boolean,
  value: number,
) {
  if (!positive(area, rho, quantity, value) || !Number.isSafeInteger(quantity)) return null;
  const length = byMass ? (value * 1e9) / (area * rho * quantity) : value;
  const volume = area * length * quantity;
  const kg = byMass ? value : (volume * rho) / 1e9;
  return positive(length, volume, kg) ? { length, volume, kg, weight: kg * 9.80665 } : null;
}

// ARNELL tap drill chart (metric coarse, cutting taps), checked 2026-12-18.
// Nominal diameter, pitch, tapping drill, medium clearance, all mm.
export const threads = [
  [3, 0.5, 2.5, 3.4],
  [4, 0.7, 3.3, 4.5],
  [5, 0.8, 4.2, 5.5],
  [6, 1, 5, 6.6],
  [8, 1.25, 6.8, 9],
  [10, 1.5, 8.5, 11],
  [12, 1.75, 10.2, 13.5],
  [16, 2, 14, 17.5],
] as const;
export function countersink(hole: number, top: number, angle: number) {
  if (!positive(hole, top, angle) || top <= hole || angle >= 180) return null;
  return (top - hole) / (2 * Math.tan((angle * Math.PI) / 360));
}

// Strong axis Iy in mm^4. Eurocode Applied IPE (10^6 mm^4) and
// terra infrastructure HEA (cm^4), checked 2026-12-18. Links in the UI.
export const profiles = {
  IPE: [
    [80, 0.8014],
    [100, 1.71],
    [120, 3.178],
    [140, 5.412],
    [160, 8.693],
    [180, 13.17],
    [200, 19.43],
    [220, 27.72],
    [240, 38.92],
    [270, 57.9],
    [300, 83.56],
  ].map(([size, i]) => ({ size, i: i * 1e6 })),
  HEA: [
    [100, 349],
    [120, 606],
    [140, 1033],
    [160, 1673],
    [180, 2510],
    [200, 3692],
    [220, 5410],
    [240, 7763],
    [260, 10455],
    [280, 13673],
    [300, 18263],
  ].map(([size, i]) => ({ size, i: i * 1e4 })),
};
export function boxInertia(b: number, h: number, t: number) {
  if (!positive(b, h, t) || 2 * t >= Math.min(b, h)) return null;
  // Two flanges and two webs, sharp corners. Avoid subtracting nearly equal moments.
  return (b * t * (3 * h * h - 6 * h * t + 4 * t * t) + t * (h - 2 * t) ** 3) / 6;
}
export function beamScreen(span: number, e: number, limit: number, load: number, i: number) {
  if (!positive(span, e, limit, load, i)) return null;
  const c = span ** 3 / (48 * e);
  const required = (load * c) / limit;
  const deflection = (load * c) / i;
  const maxLoad = (i * limit) / c;
  return positive(required, deflection, maxLoad) ? { required, deflection, maxLoad } : null;
}

// Isothermal swept volume at constant chamber pressure. Same reference as pneumatic.ts.
export function strokeFlow(
  bore: number,
  rod: number,
  retract: boolean,
  stroke: number,
  gaugeBar: number,
  mode: string,
  value: number,
) {
  if (!positive(bore, rod, stroke, gaugeBar, value) || rod >= bore) return null;
  const area = (Math.PI / 4) * (retract ? (bore - rod) * (bore + rod) : bore * bore);
  const litres = ((area * stroke) / 1e6) * (1 + gaugeBar / 1.013);
  const time =
    mode === "flow"
      ? stroke / value
      : mode === "speed"
        ? (litres * 60) / value
        : mode === "time"
          ? value
          : NaN;
  const speed = stroke / time;
  const flow = (litres * 60) / time;
  return positive(area, litres, time, speed, flow) ? { area, litres, time, speed, flow } : null;
}
