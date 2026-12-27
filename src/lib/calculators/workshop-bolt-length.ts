import { boltLength, type BoltStack } from "./bolt-length.ts";
import { threads } from "./design-tools.ts";

// ISO 4017:2022 tables 1–2, grade A only, between the stepped lines.
// Heights in mm: ISO 4032 m max, DIN 985 h max, ISO 7089 nominal washer.
// The workshop component links the exact product sheets.
export const boltSizes = [
  { d: 3, min: 6, max: 30, nut: 2.4, lock: 4, washer: 0.5 },
  { d: 4, min: 8, max: 40, nut: 3.2, lock: 5, washer: 0.8 },
  { d: 5, min: 10, max: 50, nut: 4.7, lock: 5, washer: 1 },
  { d: 6, min: 12, max: 60, nut: 5.2, lock: 6, washer: 1.6 },
  { d: 8, min: 16, max: 80, nut: 6.8, lock: 8, washer: 1.6 },
  { d: 10, min: 20, max: 100, nut: 8.4, lock: 10, washer: 2 },
  { d: 12, min: 25, max: 120, nut: 10.8, lock: 12, washer: 2.5 },
  { d: 16, min: 30, max: 150, nut: 14.8, lock: 16, washer: 3 },
].map((row) => ({ ...row, pitch: threads.find(([d]) => d === row.d)![1] }));

const series = [
  6, 8, 10, 12, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80, 90, 100, 110, 120, 130, 140,
  150,
];
function tolerance(length: number) {
  if (length <= 6) return 0.24;
  if (length <= 10) return 0.29;
  if (length <= 16) return 0.35;
  if (length <= 30) return 0.42;
  if (length <= 50) return 0.5;
  if (length <= 80) return 0.6;
  if (length <= 120) return 0.7;
  return 0.8;
}

export function boltInput(raw: string) {
  const clean = raw.trim().replace(",", ".");
  return /^(?:\d{1,4}(?:\.\d{0,3})?|\.\d{1,3})$/.test(clean) && Number(clean) > 0
    ? Number(clean)
    : NaN;
}

export type WorkshopStack = {
  d: number;
  plates: number[];
  headWasher: boolean;
  joint:
    | { type: "nut" | "lock"; nutWasher: boolean; projection: number }
    | { type: "tap"; minDepth: number; usable: number };
};
const mm = (v: number) => Math.round(v * 1000) / 1000;

export function chooseBolt({ d, plates, headWasher, joint }: WorkshopStack) {
  const row = boltSizes.find((item) => item.d === d);
  if (!row || !plates.length || plates.some((v) => !Number.isFinite(v) || v <= 0)) return null;
  const top = headWasher ? row.washer : 0;
  const bottom = joint.type !== "tap" && joint.nutWasher ? row.washer : 0;
  const nut = joint.type === "tap" ? 0 : row[joint.type];
  const grip = mm(plates.reduce((a, b) => a + b, top + bottom));
  if (joint.type !== "tap" && !(joint.projection > 0)) return null;
  const stack: BoltStack = {
    thread: d,
    thickness: grip,
    head: { kind: "plain" },
    joint:
      joint.type === "tap"
        ? { kind: "blind", engagement: joint.minDepth, usable: joint.usable }
        : { kind: "nut", nut, washers: 0, projection: joint.projection },
  };
  const bounds = boltLength(stack);
  if (!bounds) return null;
  const min = mm(bounds.min),
    max = bounds.max === null ? null : mm(bounds.max);
  const noThread = grip < row.pitch;
  const candidates = noThread
    ? []
    : series.filter((l) => l >= row.min && l <= row.max && l >= min && (max === null || l <= max));
  const options = candidates.slice(0, 2).map((length) => {
    const tol = tolerance(length);
    return {
      length,
      reach: mm(length - grip - nut),
      tol,
      check: mm(length - tol) < min || (max !== null && mm(length + tol) > max),
    };
  });
  return {
    grip,
    nut,
    top,
    bottom,
    min,
    max,
    options,
    noThread,
    shortGrip: grip < mm(3 * row.pitch),
  };
}
