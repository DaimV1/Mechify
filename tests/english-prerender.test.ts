import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { articles, CATEGORY_LABELS } from "../src/lib/articles.ts";
import { TOOLS, toolHref } from "../src/lib/tools.ts";
import { getAllRoutes } from "../src/lib/all-routes.ts";

test(
  "every prerendered route has complete content without inline reveal scripts or styles",
  { skip: !process.env.REQUIRE_PRERENDER && !existsSync("dist/en.html") },
  () => {
    for (const route of getAllRoutes()) {
      const file = route === "/" ? "dist/index.html" : `dist${route}.html`;
      const html = readFileSync(file, "utf8");
      assert.doesNotMatch(html, /<!--\$[?!]-->|id="[BS]:/, route);
      assert.doesNotMatch(html, /<[a-z][^>]*\sstyle\s*=/i, route);
      for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
        assert.match(tag, /\s(?:src=|type="application\/ld\+json")/, route);
      }
    }
  },
);

test(
  "built English URLs expose translated HTML and reciprocal discovery metadata",
  { skip: !process.env.REQUIRE_PRERENDER && !existsSync("dist/en.html") },
  () => {
    for (const route of getAllRoutes().filter((route) => route.startsWith("/en"))) {
      const html = readFileSync(`dist${route}.html`, "utf8");
      assert.ok(html.includes('<html lang="en"'), route);
      assert.ok(html.includes(`rel="canonical" href="https://www.mechify.nl${route}"`), route);
      assert.ok(html.includes('hreflang="en"'), route);
      assert.ok(html.includes('hreflang="nl"'), route);
      assert.ok(!html.includes("Technisch schema"), route);
    }
    const fit = readFileSync("dist/en/tools/fit-tolerances.html", "utf8");
    assert.ok(fit.includes("Nominal fit"));
    assert.ok(!fit.includes("Nominale passing"));
    assert.ok(
      readFileSync("dist/sitemap.xml", "utf8").includes(
        "https://www.mechify.nl/en/tools/fit-tolerances",
      ),
    );
  },
);

test(
  "catalogue entries render distinct discoverable tools and articles link to a live localised tool",
  { skip: !process.env.REQUIRE_PRERENDER && !existsSync("dist/en.html") },
  () => {
    const sitemap = readFileSync("dist/sitemap.xml", "utf8");
    const live = TOOLS.filter((tool) => tool.status === "live");
    assert.equal(new Set(live.map((tool) => tool.id)).size, live.length);
    assert.equal(new Set(articles.map((article) => article.slug)).size, articles.length);
    for (const locale of ["nl", "en"] as const) {
      const prefix = locale === "en" ? "/en" : "";
      const paths = new Set(live.map((tool) => prefix + toolHref(tool)));
      assert.equal(paths.size, live.length);
      for (const path of paths) {
        const html = readFileSync(`dist${path}.html`, "utf8");
        assert.ok(sitemap.includes(`<loc>https://www.mechify.nl${path}</loc>`), path);
        assert.ok(html.includes('class="calc-workbench"'), path);
        assert.ok(html.includes('"@type":"SoftwareApplication"'), path);
      }
      for (const article of articles) {
        const path = prefix + "/topics/" + article.slug;
        const html = readFileSync(`dist${path}.html`, "utf8");
        assert.ok(
          html.includes(`"articleSection":"${CATEGORY_LABELS[article.category][locale]}"`),
          path,
        );
        const link = html.match(
          /<a [^>]*href="([^"]+)"[^>]*>(?:Open the related tool|Open de bijbehorende tool)/,
        );
        assert.ok(link && paths.has(link[1]), `${path}: ${link?.[1]}`);
      }
    }
  },
);
