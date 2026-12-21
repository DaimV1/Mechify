import {
  bandIndex,
  DISPUTED_P6_FIRST_BAND,
  FITS,
  HOLE_FIELDS,
  SHAFT_FIELDS,
  holeDeviationAt,
  shaftDeviationAt,
} from "./iso286.ts";

export const measurementModes = [
  "manual",
  ...HOLE_FIELDS,
  ...SHAFT_FIELDS,
  ...FITS.map((fit) => fit.id),
];

// All calculation inputs in mm. Resolve to integer nanometres once, so decimal
// dimensions and uncertainty endpoints compare exactly at the input resolution.
const nm = (mm: number) => Math.round(mm * 1e6);
const mm = (nm: number) => nm / 1e6;

export function parseDimension(raw: string, micrometres = false) {
  const clean = raw.trim().replace(",", ".").replace(/^−/, "-");
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(clean)) return NaN;
  if ((clean.split(".")[1]?.length ?? 0) > (micrometres ? 3 : 6)) return NaN;
  const n = Number(clean);
  if (Math.abs(n) > 1e6 || (micrometres && n < 0)) return NaN;
  return micrometres ? mm(Math.round(n * 1000)) : n;
}

export function drawingLimits(mode: string, d: number, lower = NaN, upper = NaN) {
  if (!Number.isFinite(d) || d <= 0 || d > 1e6) return null;
  const bounds = (lo: number, hi: number) => ({
    min: mm(nm(d) + nm(lo)),
    max: mm(nm(d) + nm(hi)),
  });
  if (mode === "manual") {
    const range = bounds(lower, upper);
    if (
      !Number.isFinite(lower) ||
      !Number.isFinite(upper) ||
      range.min < 0 ||
      range.min >= range.max
    )
      return null;
    return [range];
  }
  const band = bandIndex(d);
  if (band < 0 || !measurementModes.includes(mode)) return null;
  const limits = [];
  for (const grade of mode.split("/")) {
    // Do not compare readings with disputed cells or extrapolated deviations.
    if (
      (band === 0 && grade === "p6" && DISPUTED_P6_FIRST_BAND) ||
      (d > 500 && ["F8", "G7", "d9", "f7", "g6"].includes(grade))
    )
      return null;
    const hole = HOLE_FIELDS.includes(grade) ? holeDeviationAt(grade, band) : null;
    const shaft = SHAFT_FIELDS.includes(grade) ? shaftDeviationAt(grade, band) : null;
    if (hole) limits.push(bounds(hole.EI / 1000, hole.ES / 1000));
    else if (shaft) limits.push(bounds(shaft.ei / 1000, shaft.es / 1000));
    else return null;
  }
  return limits;
}

// Touching a boundary from outside still overlaps the closed drawing interval.
export function compareReading(min: number, max: number, value: number, u: number) {
  const low = nm(value) - nm(u),
    high = nm(value) + nm(u);
  if (low >= nm(min) && high <= nm(max)) return "inside";
  if (high < nm(min) || low > nm(max)) return "outside";
  return "inconclusive";
}

export function diameterDifference(bore: number, shaft: number, boreU: number, shaftU: number) {
  const diff = nm(bore) - nm(shaft);
  const span = nm(boreU) + nm(shaftU);
  return { value: mm(diff), min: mm(diff - span), max: mm(diff + span) };
}
