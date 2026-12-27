// Millimetres. Tool width and head dimensions only. ISO 4017 e is a minimum,
// so it cannot be used to specify clearance around the corners.
export const assemblySources = {
  "4762": "https://eshop.boellhoff.de/out/media/pdf/ISO_4762_Stahl_8.8_zdpb1___en.pdf#page=1",
  "4017":
    "https://cdn.standards.iteh.ai/samples/72585/1179998ddd594550a909d6e13c416f3e/ISO-4017-2022.pdf#page=7",
};

// Böllhoff ISO 4762 steel 8.8 VZD (smooth head) and ISO 4017:2022 tables 1–2 (grade A).
export const assemblySizes = [
  { d: 4, bit: 3, dkMax: 7, socketKMax: 4, spanner: 7, hexKMax: 2.925 },
  { d: 5, bit: 4, dkMax: 8.5, socketKMax: 5, spanner: 8, hexKMax: 3.65 },
  { d: 6, bit: 5, dkMax: 10, socketKMax: 6, spanner: 10, hexKMax: 4.15 },
  { d: 8, bit: 6, dkMax: 13, socketKMax: 8, spanner: 13, hexKMax: 5.45 },
  { d: 10, bit: 8, dkMax: 16, socketKMax: 10, spanner: 16, hexKMax: 6.58 },
  { d: 12, bit: 10, dkMax: 18, socketKMax: 12, spanner: 18, hexKMax: 7.68 },
  { d: 14, bit: 12, dkMax: 21, socketKMax: 14, spanner: 21, hexKMax: 8.98 },
  { d: 16, bit: 14, dkMax: 24, socketKMax: 16, spanner: 24, hexKMax: 10.18 },
  { d: 20, bit: 17, dkMax: 30, socketKMax: 20, spanner: 30, hexKMax: 12.715 },
];

export function assemblyHead(standard: string, size: string) {
  const row = assemblySizes.find(({ d }) => String(d) === size);
  if (!row) return null;
  if (standard === "4762") return { tool: row.bit, height: row.socketKMax, diameter: row.dkMax };
  if (standard === "4017") return { tool: row.spanner, height: row.hexKMax, diameter: null };
  return null;
}
