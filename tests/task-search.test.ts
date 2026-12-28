import { test } from "node:test";
import assert from "node:assert/strict";
import { recognizeTask } from "../src/lib/task-search.ts";
import { matchTools } from "../src/lib/tools.ts";
import { matchesCad } from "../src/lib/cad-search.ts";

test("shared size search retains nominal, precision, case and family", () => {
  assert.equal(recognizeTask("M8")?.toolkit.threads.thread, "8");
  assert.equal(recognizeTask("M8")?.workshop?.fields.thread, "8");
  assert.equal(recognizeTask("M8×1")?.toolkit["thread-id"].pitch, "1");
  assert.equal(recognizeTask("G1/4")?.workshop?.fields.size, "G 1/4");
  assert.deepEqual(recognizeTask("G1/4")?.toolkit["thread-id"], {
    od: "13.16",
    pitch: "19",
    unit: "tpi",
    shape: "straight",
  });
  for (const term of ["H7", "h7"]) {
    assert.deepEqual(recognizeTask(term)?.toolkit.measurement, { mode: term, d: "" });
    assert.equal(recognizeTask(term)?.workshop?.fields.fitClass, term);
  }
  for (const mode of ["H7", "h7", "H7/g6"]) {
    const hit = recognizeTask("Ø25,5 " + mode);
    assert.deepEqual(hit?.toolkit.measurement, { mode, d: "25.5" });
    assert.equal(hit?.workshop?.fields.fit || hit?.workshop?.fields.fitClass, mode);
  }
  for (const q of ["Ra 1,6", "ra 1.6 µm"])
    assert.deepEqual(recognizeTask(q)?.toolkit.roughness, { param: "Ra", limit: "1.6" });
  for (const q of ["M999", "M8x9", "Ra 0", "25 H99"]) assert.deepEqual(matchTools(q), []);
});

test("CAD file extensions and compact DIN identifiers", () => {
  for (const q of ["STEP", ".stp", ".step"]) {
    assert.ok(matchesCad(q, "STEP"));
    assert.deepEqual(
      matchTools(q).map((t) => t.id),
      ["cad-resources", "macros"],
    );
  }
  assert.ok(matchesCad("DIN471", "DIN 471/472"));
  assert.equal(recognizeTask("DIN472")?.toolkit["seeger-grooves"].kind, "boring");
});
