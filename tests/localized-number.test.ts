import { test } from "node:test";
import assert from "node:assert/strict";
import { numberFor } from "../src/lib/i18n/number.ts";
import { fmtAbsolute } from "../src/lib/calculators/iso286.ts";
import { fmtIso2768 } from "../src/lib/calculators/iso2768.ts";
test("localized dimensions keep thousands distinct and trailing zeroes", () => {
  assert.equal(numberFor("en", fmtAbsolute, 1178.25), "1\u202f178.250");
  assert.equal(numberFor("nl", fmtAbsolute, 1178.25), "1.178,250");
  assert.equal(numberFor("en", fmtIso2768, 0.2), "±0.2");
  assert.equal(numberFor("en", fmtIso2768, null), "—");
});
