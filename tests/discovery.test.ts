import test from "node:test";
import { strict as assert } from "node:assert";
import { cpSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDiscovery } from "../scripts/check-discovery.mjs";
import { getAllRoutes } from "../src/lib/all-routes.ts";
import { existsSync } from "node:fs";

test(
  "release gate rejects a missing static page, broken language pair or crawler block",
  { skip: !process.env.REQUIRE_PRERENDER && !existsSync("dist/en.html") },
  () => {
    const folder = mkdtempSync(join(tmpdir(), "mechify-discovery-"));
    try {
      const routes = getAllRoutes();
      for (const name of [
        "robots.txt",
        "sitemap.xml",
        ...routes.map((path) => (path === "/" ? "index.html" : path.slice(1) + ".html")),
      ]) {
        cpSync(join("dist", name), join(folder, name));
      }
      checkDiscovery(folder, routes);
      const target = join(folder, "en.html");
      const original = readFileSync(target, "utf8");
      writeFileSync(target, original.replace('hreflang="nl"', 'hreflang="de"'));
      assert.throws(() => checkDiscovery(folder, routes), /Missing alternate nl on \/en/);
      rmSync(target);
      assert.throws(() => checkDiscovery(folder, routes), /ENOENT/);
      writeFileSync(join(folder, "robots.txt"), "User-agent: *\nDisallow: /");
      assert.throws(() => checkDiscovery(folder, routes), /crawler configuration/);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  },
);
