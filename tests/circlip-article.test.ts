import assert from "node:assert/strict";
import { it } from "node:test";
import { articles } from "../src/lib/articles.ts";
import { toolkitCopy } from "../src/lib/i18n/toolkit-pages.ts";
import { SEEGER_SOURCES } from "../src/lib/toolkit/seeger.ts";

it("circlip article describes current per-part evidence without unsupported tolerance classes", () => {
  const article = articles.find((a) => a.slug === "borgveer-twee-groeven-niet-een");
  assert.ok(article);
  assert.equal(article.reviewedDateIso, "2026-12-18");
  for (const locale of ["nl", "en"] as const) {
    const text = [
      article.basis[locale],
      article.intro[locale],
      ...(toolkitCopy("seeger", locale).faq ?? []).map(({ a }) => a),
      ...article.sections.flatMap((section) => section.map((part) => part[locale])),
    ].join(" ");
    assert.doesNotMatch(
      text,
      /\b(?:h11|H11|H13|IT11)\b|only d1 = 20|alleen d1 = 20|one verified point|enige geverifieerde punt/i,
    );
    for (const prefix of ["DSH", "DHO"]) {
      const count = Object.values(SEEGER_SOURCES).filter((s) => s.part.startsWith(prefix)).length;
      assert.ok(text.includes(`${count} ${prefix}`));
      assert.ok(text.includes(`${prefix}-20`));
    }
  }
});
