import assert from "node:assert/strict";
import { test } from "node:test";
import { matchTools, readStoredDiameter, storeDiameter } from "../src/lib/tools.ts";

test("ring vocabulary and compact standard identifiers resolve to the groove tool", () => {
  for (const q of ["zekerring", "borgring", "borgveer", "circlip", "DIN471", "DIN 472"]) {
    assert.deepEqual(
      matchTools(q).map((t) => t.slug),
      ["seeger-grooves"],
      q,
    );
  }
});
test("blocked storage still permits diameter entry and fallback", () => {
  Object.defineProperty(globalThis, "window", { value: {}, configurable: true });
  Object.defineProperty(globalThis, "sessionStorage", {
    get() {
      throw new Error("blocked");
    },
    configurable: true,
  });
  try {
    storeDiameter("25");
    assert.equal(readStoredDiameter({ fallback: "15" }), "15");
  } finally {
    Reflect.deleteProperty(globalThis, "sessionStorage");
    Reflect.deleteProperty(globalThis, "window");
  }
});

test("design and analysis tools are reachable through Dutch and English searches", () => {
  for (const [id, nl, en] of [
    ["tolerance-stack", "maatketen", "tolerance stack"],
    ["material-weight", "gewicht", "material mass"],
    ["threads", "tapgat", "tap drill"],
    ["profile-selector", "profielkeuze", "beam profile"],
    ["pneumatic-flow", "luchtdebiet", "air flow"],
    ["combined-shaft", "buigmoment", "combined loading"],
    ["spring", "drukveer", "compression spring"],
    ["weld", "hoeklas", "fillet weld"],
    ["conveyor", "transportband", "belt conveyor"],
    ["measurement", "meetonzekerheid", "dimension check"],
    ["roughness", "oppervlakteruwheid", "surface finish"],
    ["machining", "snijsnelheid", "spindle speed"],
    ["bolt-circle", "steekcirkel", "pitch circle"],
    ["taper", "conushoek", "taper"],
    ["thread-id", "fijnmetrisch", "fine pitch"],
    ["bolt-length", "klemlengte", "bolt length"],
    ["thermal-expansion", "uitzettingscoefficient", "thermal expansion"],
  ]) {
    for (const query of [nl, en]) {
      const match = matchTools(query).find((tool) => tool.id === id);
      assert.equal(match?.status, "live", query);
      assert.equal(match?.section, "calculators", query);
      assert.equal(match?.slug, id, query);
    }
  }
});
