import assert from "node:assert/strict";
import { test } from "node:test";
import { getAllRoutes } from "../src/lib/all-routes.ts";
import { nextSteps } from "../src/lib/next-steps.ts";
import { TOOLS, toolHref } from "../src/lib/tools.ts";

test("each live tool offers a distinct live next step and a bilingual guide", () => {
  const live = TOOLS.filter((t) => t.status === "live");
  const routes = new Set(getAllRoutes());
  assert.deepEqual(Object.keys(nextSteps).sort(), live.map((t) => t.id).sort());
  for (const { id } of live) {
    const step = nextSteps[id];
    const tool = live.find((t) => t.id === step.tool);
    assert.ok(tool, id);
    assert.notEqual(step.tool, id);
    assert.ok(step.nl.trim() && step.en.trim() && step.nl !== step.en, id);
    for (const prefix of ["", "/en"]) {
      assert.ok(routes.has(prefix + toolHref(tool)), id);
      assert.ok(routes.has(prefix + "/topics/" + step.guide), id);
    }
  }
});
