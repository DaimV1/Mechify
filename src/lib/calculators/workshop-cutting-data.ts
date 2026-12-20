export type MachiningOperation = "drill" | "mill" | "turn";

type MaterialRow = {
  code: string;
  names: readonly [string, string];
  min: number;
  start: number;
  max: number;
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
      },
      {
        code: "P2.1.Z.AN",
        names: ["Laaggelegeerd staal, gegloeid · 175 HB", "Low-alloy steel, annealed · 175 HB"],
        min: 80,
        start: 110,
        max: 140,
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
      },
      {
        code: "M1.0.Z.AQ",
        names: ["RVS · 200 HB", "Stainless steel · 200 HB"],
        min: 315,
        start: 320,
        max: 325,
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
      },
      {
        code: "K2.2.C.UT",
        names: ["Gietijzer · 245 HB", "Cast iron · 245 HB"],
        min: 220,
        start: 245,
        max: 280,
      },
    ],
  },
};
