import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

// Check the generated files, independently of the Vite metadata emitter.
export function checkDiscovery(directory, routes) {
  const base = "https://www.mechify.nl";
  const read = (file) => readFileSync(path.join(directory, file), "utf8");
  const robots = read("robots.txt").trim().split(/\r?\n/).filter(Boolean);
  assert.deepEqual(
    robots,
    ["User-agent: *", "Allow: /", "Sitemap: " + base + "/sitemap.xml"],
    "Unexpected crawler configuration",
  );
  const sitemap = read("sitemap.xml");
  const records = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  const index = new Map(
    records.map(([, record]) => [record.match(/<loc>(.*?)<\/loc>/)?.[1], record]),
  );
  assert.equal(records.length, routes.length, "Sitemap route count");
  assert.equal(index.size, routes.length, "Duplicate sitemap URLs");
  for (const route of routes) {
    const english = /^\/en(?:\/|$)/.test(route);
    const canonical = base + (route === "/" ? "" : route);
    const record = index.get(canonical);
    assert.ok(record, "Missing sitemap entry " + canonical);
    const html = read(route === "/" ? "index.html" : route.slice(1) + ".html");
    assert.ok(
      html.includes('<div id="root">') && !html.includes('<div id="root"></div>'),
      "Missing static content " + route,
    );
    assert.ok(
      html.includes('<html lang="' + (english ? "en" : "nl") + '"'),
      "Wrong page language " + route,
    );
    const head = html.split("</head>")[0];
    assert.ok(
      head.includes('<link rel="canonical" href="' + canonical + '"'),
      "Wrong canonical " + route,
    );
    const suffix = route === "/" ? "" : route.replace(/^\/en(?=\/|$)/, "");
    for (const language of ["nl", "en", "x-default"]) {
      const href = base + (language === "en" ? "/en" : "") + suffix;
      const link = 'rel="alternate" hreflang="' + language + '" href="' + href + '"';
      assert.ok(
        head.includes("<link " + link) && record.includes("<xhtml:link " + link),
        "Missing alternate " + language + " on " + route,
      );
    }
  }
}
