import assert from "node:assert/strict";
import { test } from "node:test";
import { articles, CATEGORY_LABELS } from "../src/lib/articles.ts";
import { practicalArticles } from "../src/lib/practical-articles.ts";
import { getAllRoutes } from "../src/lib/all-routes.ts";
import { TOOLS } from "../src/lib/tools.ts";

test("practical guides have distinct bilingual routes, examples and live tools", () => {
  const routes = new Set(getAllRoutes());
  assert.equal(new Set(articles.map((a) => a.slug)).size, articles.length);
  for (const a of practicalArticles) {
    assert.ok(CATEGORY_LABELS[a.category]);
    assert.ok(TOOLS.some((t) => t.status === "live" && t.id === a.tool), a.tool);
    assert.equal(new URL(a.source[1]).protocol, "https:");
    for (const locale of ["nl", "en"] as const) {
      assert.ok(routes.has((locale === "nl" ? "" : "/en") + "/topics/" + a.slug));
      for (const field of [a.title, a.question, a.intro, a.basis, ...a.sections.flat()])
        assert.ok(field[locale].trim());
      assert.match(a.sections.map((s) => s[1][locale]).join(" "), /\d/);
    }
  }
});
