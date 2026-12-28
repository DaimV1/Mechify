import { threads } from "./design-tools.ts";

type Family = "coarse" | "fine" | "BSPP" | "BSPT" | "NPT" | "UNC" | "UNF";
type Thread = {
  family: Family;
  name: string;
  od: number;
  pitch: number;
  tpi?: number;
  shape: "straight" | "taper";
  drill?: number;
};

// VÖLKEL DIN 2181 hand taps. Nominal OD, pitch, cutting drill (mm).
const fine = [
  [6, 0.5, 5.5],
  [6, 0.75, 5.2],
  [8, 0.5, 7.5],
  [8, 0.75, 7.2],
  [8, 1, 7],
  [10, 0.75, 9.2],
  [10, 1, 9],
  [10, 1.25, 8.8],
  [12, 1, 11],
  [12, 1.25, 10.8],
  [12, 1.5, 10.5],
  [14, 1, 13],
  [14, 1.25, 12.8],
  [14, 1.5, 12.5],
  [16, 1, 15],
  [16, 1.5, 14.5],
] as const;

// Swagelok MS-13-77 male identification diameters, BSP checked against Parker Section E (3/8 in is 16.66 mm).
// Nominal pipe size, BSP OD and TPI, NPT OD and TPI. These are not pipe ODs.
const pipe = [
  ["1/8", 9.73, 28, 10.18, 27],
  ["1/4", 13.16, 19, 13.54, 18],
  ["3/8", 16.66, 19, 16.98, 18],
  ["1/2", 20.96, 14, 21.14, 14],
  ["3/4", 26.44, 14, 26.49, 14],
  ["1", 33.25, 11, 33.14, 11.5],
] as const;

// Allied Machine Unified National chart. Inch fraction, TPI and drill in inches per series.
const unified = [
  ["1/4", 1 / 4, 20, 0.201, 28, 0.213],
  ["5/16", 5 / 16, 18, 0.257, 24, 0.272],
  ["3/8", 3 / 8, 16, 5 / 16, 24, 0.332],
  ["7/16", 7 / 16, 14, 0.368, 20, 0.386],
  ["1/2", 1 / 2, 13, 27 / 64, 20, 29 / 64],
  ["5/8", 5 / 8, 11, 17 / 32, 18, 37 / 64],
  ["3/4", 3 / 4, 10, 21 / 32, 16, 11 / 16],
] as const;

function metric(family: "coarse" | "fine", od: number, pitch: number, drill: number): Thread {
  return { family, name: "M" + od + " × " + pitch, od, pitch, shape: "straight", drill };
}

export const THREAD_CATALOG: readonly Thread[] = [
  ...threads.map(([od, pitch, drill]) => metric("coarse", od, pitch, drill)),
  ...fine.map(([od, pitch, drill]) => metric("fine", od, pitch, drill)),
  ...pipe.flatMap(([size, od, tpi, nptOd, nptTpi]): Thread[] => [
    { family: "BSPP", name: "G " + size, od, tpi, pitch: 25.4 / tpi, shape: "straight" },
    { family: "BSPT", name: "R " + size, od, tpi, pitch: 25.4 / tpi, shape: "taper" },
    {
      family: "NPT",
      name: size + "-" + nptTpi + " NPT",
      od: nptOd,
      tpi: nptTpi,
      pitch: 25.4 / nptTpi,
      shape: "taper",
    },
  ]),
  ...unified.flatMap(([size, inches, coarse, coarseDrill, fine, fineDrill]): Thread[] => [
    {
      family: "UNC",
      name: size + "-" + coarse + " UNC",
      od: Number((inches * 25.4).toFixed(6)),
      tpi: coarse,
      pitch: 25.4 / coarse,
      shape: "straight",
      drill: coarseDrill * 25.4,
    },
    {
      family: "UNF",
      name: size + "-" + fine + " UNF",
      od: Number((inches * 25.4).toFixed(6)),
      tpi: fine,
      pitch: 25.4 / fine,
      shape: "straight",
      drill: fineDrill * 25.4,
    },
  ]),
];

// Search windows are heuristics, never tolerance bands or an inspection verdict.
export function identifyThread(od: number, value: number, unit: string, shape: string) {
  if (
    !Number.isFinite(od) ||
    od <= 0 ||
    !Number.isFinite(value) ||
    value <= 0 ||
    !["mm", "tpi"].includes(unit) ||
    !["straight", "taper", "unknown"].includes(shape)
  )
    return null;
  const pitch = unit === "tpi" ? 25.4 / value : value;
  return THREAD_CATALOG.filter(
    (row) =>
      (shape === "unknown" || row.shape === shape) &&
      Math.abs(row.od - od) <= (row.shape === "straight" ? 0.4 : 0.65) + 1e-10 &&
      Math.abs(row.pitch - pitch) <= row.pitch * 0.02 + 1e-10,
  );
}
