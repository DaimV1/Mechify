/** Rotor Clip DSH (shaft) and DHO (bore) dimensions in mm for the sizes listed here.
 * Product pages supply Dg limits, W and Y min. Printed catalogue headings identify W
 * as a minimum. No upper width, load capacity or DIN compliance is inferred.
 */
export type SeegerKind = "as" | "boring";
export type SeegerSource = {
  part: string;
  url: string;
  checkedDate: string;
  diameterMin: number;
  diameterMax: number;
  width: number;
  edgeMarginMin: number;
  widthMinimumSource: { url: string; page: number; checkedDate: string };
};

type Groove = [diameterMin: number, diameterMax: number, width: number, edgeMarginMin: number];
const catalogue: [nominal: number, shaft: Groove, bore?: Groove][] = [
  [3, [2.76, 2.8, 0.5, 0.3]],
  [4, [3.76, 3.8, 0.5, 0.3]],
  [5, [4.76, 4.8, 0.7, 0.3]],
  [6, [5.66, 5.7, 0.8, 0.5]],
  [7, [6.64, 6.7, 0.9, 0.5]],
  [8, [7.54, 7.6, 0.9, 0.6], [8.4, 8.49, 0.9, 0.6]],
  [9, [8.54, 8.6, 1.1, 0.6], [9.4, 9.49, 0.9, 0.6]],
  [10, [9.54, 9.6, 1.1, 0.6], [10.4, 10.51, 1.1, 0.6]],
  [11, [10.39, 10.5, 1.1, 0.8], [11.4, 11.51, 1.1, 0.6]],
  [12, [11.39, 11.5, 1.1, 0.8], [12.5, 12.61, 1.1, 0.8]],
  [13, [12.29, 12.4, 1.1, 0.9], [13.6, 13.71, 1.1, 0.9]],
  [14, [13.29, 13.4, 1.1, 0.9], [14.6, 14.71, 1.1, 0.9]],
  [15, [14.19, 14.3, 1.1, 1.1], [15.7, 15.81, 1.1, 1.1]],
  [16, [15.09, 15.2, 1.1, 1.2], [16.8, 16.91, 1.1, 1.2]],
  [17, [16.09, 16.2, 1.1, 1.2], [17.8, 17.91, 1.1, 1.2]],
  [18, [16.89, 17, 1.3, 1.5], [19, 19.13, 1.1, 1.5]],
  [19, [17.89, 18, 1.3, 1.5], [20, 20.13, 1.1, 1.5]],
  [20, [18.87, 19, 1.3, 1.5], [21, 21.13, 1.1, 1.5]],
  [21, [19.87, 20, 1.3, 1.5], [22, 22.13, 1.1, 1.5]],
  [22, [20.87, 21, 1.3, 1.5], [23, 23.13, 1.1, 1.5]],
  [24, [22.69, 22.9, 1.3, 1.7], [25.2, 25.41, 1.3, 1.8]],
  [25, [23.69, 23.9, 1.3, 1.7], [26.2, 26.41, 1.3, 1.8]],
  [26, [24.69, 24.9, 1.3, 1.7], [27.2, 27.41, 1.3, 1.8]],
  [28, [26.35, 26.6, 1.6, 2.1], [29.4, 29.61, 1.3, 2.1]],
  [30, [28.35, 28.6, 1.6, 2.1], [31.4, 31.65, 1.3, 2.1]],
  [32, [30.05, 30.3, 1.6, 2.6], [33.7, 33.95, 1.3, 2.6]],
  [35, [32.75, 33, 1.6, 3], [37, 37.25, 1.6, 3]],
  [36, [33.75, 34, 1.85, 3], [38, 38.25, 1.6, 3]],
  [38, [35.75, 36, 1.85, 3], [40, 40.25, 1.6, 3]],
  [40, [37.25, 37.5, 1.85, 3.8], [42.5, 42.75, 1.85, 3.8]],
  [42, [39.25, 39.5, 1.85, 3.8], [44.5, 44.75, 1.85, 3.8]],
  [45, [42.25, 42.5, 1.85, 3.8], [47.5, 47.75, 1.85, 3.8]],
  [48, [45.25, 45.5, 1.85, 3.8], [50.5, 50.8, 1.85, 3.8]],
  [50, [46.75, 47, 2.15, 4.5], [53, 53.3, 2.15, 4.5]],
  [52, [48.75, 49, 2.15, 4.5], [55, 55.3, 2.15, 4.5]],
  [55, [51.7, 52, 2.15, 4.5], [58, 58.3, 2.15, 4.5]],
  [58, [54.7, 55, 2.15, 4.5], [61, 61.3, 2.15, 4.5]],
  [60, [56.7, 57, 2.15, 4.5], [63, 63.3, 2.15, 4.5]],
  [62, [58.7, 59, 2.15, 4.5], [65, 65.3, 2.15, 4.5]],
  [65, [61.7, 62, 2.65, 4.5], [68, 68.3, 2.65, 4.5]],
  [68, [64.7, 65, 2.65, 4.5], [71, 71.3, 2.65, 4.5]],
  [70, [66.7, 67, 2.65, 4.5], [73, 73.3, 2.65, 4.5]],
  [72, [68.7, 69, 2.65, 4.5], [75, 75.3, 2.65, 4.5]],
  [75, [71.7, 72, 2.65, 4.5], [78, 78.3, 2.65, 4.5]],
  [78, [74.7, 75, 2.65, 4.5], [81, 81.35, 2.65, 4.5]],
  [80, [76.2, 76.5, 2.65, 5.3], [83.5, 83.85, 2.65, 5.3]],
  [85, [81.15, 81.5, 3.15, 5.3], [88.5, 88.85, 3.15, 5.3]],
  [90, [86.15, 86.5, 3.15, 5.3], [93.5, 93.85, 3.15, 5.3]],
  [95, [91.15, 91.5, 3.15, 5.3], [98.5, 98.85, 3.15, 5.3]],
  [100, [96.15, 96.5, 3.15, 5.3], [103.5, 103.85, 3.15, 5.3]],
];

export const SEEGER_CHECKED = "2026-12-18";

function evidence(series: "DSH" | "DHO", d: number, groove: Groove): SeegerSource {
  const part = `${series}-${d}`;
  // Printed page numbers for the selected nominal sizes in each series.
  const page =
    series === "DSH" ? (d <= 35 ? 82 : d <= 85 ? 83 : 84) : d <= 38 ? 68 : d <= 80 ? 69 : 70;
  const [diameterMin, diameterMax, width, edgeMarginMin] = groove;
  return {
    part,
    diameterMin,
    diameterMax,
    width,
    edgeMarginMin,
    url: `https://www.rotorclip.com/product/${part.toLowerCase()}/`,
    checkedDate: SEEGER_CHECKED,
    widthMinimumSource: {
      url: `https://rcwebcatalog.s3.amazonaws.com/${series.toLowerCase()}.pdf`,
      page,
      checkedDate: SEEGER_CHECKED,
    },
  };
}

export const SEEGER_SOURCES: Record<string, SeegerSource> = Object.fromEntries(
  catalogue.flatMap(([d, shaft, bore]) => [
    [`as-${d}`, evidence("DSH", d, shaft)],
    ...(bore ? [[`boring-${d}`, evidence("DHO", d, bore)]] : []),
  ]),
);

export function isVerifiedSeeger(d1: number, kind?: SeegerKind): boolean {
  return kind
    ? Boolean(SEEGER_SOURCES[`${kind}-${d1}`])
    : Boolean(SEEGER_SOURCES[`as-${d1}`] && SEEGER_SOURCES[`boring-${d1}`]);
}

// The nominal groove root is the larger Dg limit for shafts and the smaller one for bores.
export const SEEGER = catalogue.map(([d1, shaft, bore]) => ({
  d1,
  d2as: shaft[1],
  d2bor: bore?.[0] ?? null,
}));
export type SeegerRow = (typeof SEEGER)[number];

export function grooveDepth(d1: number, d2: number) {
  return Math.round(Math.abs(d1 - d2) * 50) / 100;
}

export function lookupSeeger(d1: number) {
  return SEEGER.find((row) => row.d1 === d1) ?? null;
}

export function seegerFor(row: SeegerRow, kind: SeegerKind) {
  const d2 = kind === "as" ? row.d2as : row.d2bor;
  if (d2 == null) return null;
  const source = SEEGER_SOURCES[`${kind}-${row.d1}`];
  if (!source) return null;
  return {
    d2,
    b: source.width,
    t: grooveDepth(row.d1, d2),
    source,
    verified: true,
  };
}

export function fmtSeeger(n: number) {
  const digits = Number.isInteger(n) ? 0 : Math.round(n * 10) === n * 10 ? 1 : 2;
  return n.toFixed(digits).replace(".", ",");
}

export function fmtSeeger3(n: number) {
  return n.toFixed(3).replace(".", ",").replace(/0+$/, "").replace(/,$/, ",0");
}
