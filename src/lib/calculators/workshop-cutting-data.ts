export type MachiningOperation = "drill" | "mill" | "turn";

const drillFeedBands = [
  [10, 11.99],
  [12, 13.99],
  [14, 15.99],
  [16, 20.99],
  [21, 25.99],
  [26, 33],
] as const;

type MaterialRow = {
  code: string;
  names: readonly [string, string];
  min: number;
  start: number;
  max: number;
  feed?: number | readonly [number, number, number, number, number, number];
};

type ToolPreset = {
  tool: string;
  source: string;
  setup: readonly [string, string];
  diameter?: readonly [number, number];
  materials: readonly MaterialRow[];
};

// Catalog starting values, only for the exact tool, material and application shown.
// Diameter limits apply to the drill family in the cited metric table.
export const WORKSHOP_CUTTING_DATA: Record<MachiningOperation, ToolPreset> = {
  drill: {
    tool: "Sandvik CoroDrill 870 · 4334-PM",
    source:
      "https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/tools/drilling/corodrill-870/cutting-data-recommendations-corodrill-870-metric-lt-6xd.pdf#page=1",
    setup: ["Boren <6×D · boor-Ø 10–33 mm", "Drilling <6×D · drill Ø 10–33 mm"],
    diameter: [10, 33],
    materials: [
      {
        code: "P1.1.Z.AN",
        names: ["Ongelegeerd staal · 125 HB", "Unalloyed steel · 125 HB"],
        min: 80,
        start: 120,
        max: 160,
        feed: [0.18, 0.2, 0.25, 0.32, 0.34, 0.34],
      },
      {
        code: "P2.1.Z.AN",
        names: ["Laaggelegeerd staal, gegloeid · 175 HB", "Low-alloy steel, annealed · 175 HB"],
        min: 80,
        start: 110,
        max: 140,
        feed: [0.18, 0.2, 0.25, 0.32, 0.36, 0.4],
      },
    ],
  },
  mill: {
    tool: "Sandvik CoroMill 390 · R390-11 T3 08M-PL 530",
    source: "https://www.sandvik.coromant.com/en-gb/product-details?c=R390-11+T3+08M-PL+++530",
    setup: [
      "Licht schouderfrezen · 90° · fz 0,08 mm/tand",
      "Light shoulder milling · 90° · fz 0.08 mm/tooth",
    ],
    materials: [
      {
        code: "P2.1.Z.AN",
        names: ["Laaggelegeerd staal, gegloeid · 175 HB", "Low-alloy steel, annealed · 175 HB"],
        min: 350,
        start: 355,
        max: 360,
        feed: 0.08,
      },
      {
        code: "M1.0.Z.AQ",
        names: ["RVS · 200 HB", "Stainless steel · 200 HB"],
        min: 315,
        start: 320,
        max: 325,
        feed: 0.08,
      },
    ],
  },
  turn: {
    tool: "Sandvik CoroTurn 107 · VBMT 16 04 04-PM 4425",
    source: "https://www.sandvik.coromant.com/en-gb/product-details?c=VBMT+16+04+04-PM++++4425",
    setup: [
      "Instelhoek 93° · ap 1,5 mm · fn 0,14 mm/omw",
      "Entering angle 93° · ap 1.5 mm · fn 0.14 mm/rev",
    ],
    materials: [
      {
        code: "P2.1.Z.AN",
        names: ["Laaggelegeerd staal, gegloeid · 175 HB", "Low-alloy steel, annealed · 175 HB"],
        min: 375,
        start: 405,
        max: 450,
        feed: 0.14,
      },
      {
        code: "K2.2.C.UT",
        names: ["Gietijzer · 245 HB", "Cast iron · 245 HB"],
        min: 220,
        start: 245,
        max: 280,
        feed: 0.14,
      },
    ],
  },
};

// The source table lists recommended fn by drill diameter, and fz by mill insert and material.
// Gaps in the published diameter bands deliberately produce no feed suggestion.
export function workshopCatalogFeed(row: MaterialRow | null, diameter: number | null) {
  if (!row?.feed || diameter === null) return null;
  if (typeof row.feed === "number") return row.feed;
  const band = drillFeedBands.findIndex(([min, max]) => diameter >= min && diameter <= max);
  return row.feed[band] ?? null;
}

// Match the full machining calculator so every accepted input survives handoff.
export function spindleInput(raw: string) {
  const clean = raw.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(clean)) return null;
  const n = Number(clean);
  return n > 0 && n <= 1e6 ? n : null;
}
