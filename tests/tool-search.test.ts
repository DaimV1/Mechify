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
