import { test } from "node:test";
import assert from "node:assert/strict";
import { eligibleProduct, lockingTasks } from "../src/lib/workshop-locking.ts";

test("only explicit scope and task confirmations show a candidate", () => {
  for (const task of lockingTasks) {
    for (const scope of ["", "food", "other", "unknown"])
      assert.equal(eligibleProduct(task.id, scope, "yes"), undefined);
    for (const match of ["", "no", "unknown"])
      assert.equal(eligibleProduct(task.id, "normal", match), undefined);
    assert.equal(new URL(task.source).protocol, "https:");
  }
  assert.equal(eligibleProduct("unknown", "normal", "yes"), undefined);
});
test("distinguish threadlocker, retaining compounds, anti-seize and sealant", () => {
  const product = (task: string) => eligibleProduct(task, "normal", "yes")?.product;
  assert.equal(product("bolt"), "LOCTITE 243");
  assert.equal(product("air"), "LOCTITE 542");
  assert.equal(product("stainless"), "LOCTITE LB 8009");
  assert.equal(product("bearing"), "LOCTITE 641");
  assert.equal(product("sleeve"), "LOCTITE 638");
  assert.equal(product("guide"), "THK AFB-LF");
  assert.equal(product("seal"), "Parker O-Lube");
});
