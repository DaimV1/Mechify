import assert from "node:assert/strict";
import { test } from "node:test";
import { categoryById, convert, formatQty, parseQty, unitById } from "../src/lib/toolkit/units.ts";

test("scientific notation retains exponent and magnitude in both directions", () => {
  const length = categoryById("lengte");
  const inch = unitById(length, "in");
  const mm = unitById(length, "mm");
  assert.equal(formatQty(convert(parseQty("1e-3")!, inch, mm)), "0,0254");
  assert.equal(formatQty(convert(parseQty("2,54E-2")!, mm, inch), "en"), "0.001");
  assert.equal(parseQty("-1.25E+2"), -125);
  for (const bad of ["1e-", "1--2", "1e-400", "1e400", "2..2", "1 2"])
    assert.equal(parseQty(bad), null);
  for (const n of [1e-7, 0.00000123, -3.1e15]) assert.equal(parseQty(formatQty(n)), n);
});
