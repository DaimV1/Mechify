import { ARTICLE_AUTHOR, CATEGORY_LABELS, articles } from "./src/lib/articles.ts";
import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { SECTIONS, TOOLS, toolHref } from "./src/lib/tools.ts";
import { getAllRoutes } from "./src/lib/all-routes.ts";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SITE_URL = "https://www.mechify.nl";

function languageLinks(base, xml = false) {
  const tag = xml ? "xhtml:link" : "link";
  return [
    ["nl", base === "/" ? "" : base],
    ["en", "/en" + (base === "/" ? "" : base)],
    ["x-default", base === "/" ? "" : base],
  ]
    .map(
      ([lang, path]) =>
        `<${tag} rel="alternate" hreflang="${lang}" href="${SITE_URL}${path}"${xml ? " /" : ""}>`,
    )
    .join("");
}

/** Emits robots.txt and sitemap.xml from the same tool/section data the app renders, so they can't drift. */
function sitemapPlugin() {
  return {
    name: "mechify-sitemap",
    apply: "build",
    closeBundle() {
      const routes = getAllRoutes();

      const revision =
        process.env.VERCEL_GIT_COMMIT_SHA ||
        execFileSync("git", ["rev-parse", "HEAD"], { cwd: __dirname, encoding: "utf8" }).trim();
      fs.writeFileSync(
        path.resolve(__dirname, "dist/build-revision.json"),
        JSON.stringify({ revision }),
      );
      const template = fs.readFileSync(path.resolve(__dirname, "dist/index.html"), "utf8");
      const escape = (s) =>
        s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
      for (const route of routes) {
        const locale = /^\/en(?:\/|$)/.test(route) ? "en" : "nl";
        const baseRoute = route.replace(/^\/en(?=\/|$)/, "") || "/";
        const tool = TOOLS.find((t) => toolHref(t) === baseRoute),
          article = articles.find((a) => "/topics/" + a.slug === baseRoute);
        const labels = {
          "/toolkit": "Engineeringtoolkit",
          "/workshop": "Werkplaats",
          "/topics": "Engineeringtopics",
          "/cad-workflows": "CAD-workflows",
          "/about": "Over Mechify",
          "/tables": "Tabellen en normen",
          "/materials": "Materialen",
          "/tools": "Maatvoering en verbindingen",
          "/calculators": "Rekenmodules",
          "/cad": "CAD-bibliotheken en macro’s",
        };
        const shortTitle =
          tool?.title[locale] ||
          article?.title[locale] ||
          (locale === "en"
            ? {
                "/": "Mechify",
                "/toolkit": "Engineering toolkit",
                "/workshop": "Workshop",
                "/topics": "Engineering topics",
                "/cad-workflows": "CAD workflows",
                "/about": "About Mechify",
                "/tables": "Tables and standards",
                "/materials": "Materials",
                "/tools": "Dimensions and connections",
                "/calculators": "Calculators",
                "/cad": "CAD libraries and macros",
              }[baseRoute]
            : labels[baseRoute]) ||
          "Mechify";
        const rawTitle = shortTitle === "Mechify" ? shortTitle : shortTitle + " — Mechify";
        const rawDescription =
          tool?.blurb[locale] ||
          article?.intro[locale] ||
          (baseRoute === "/workshop" &&
            (locale === "en"
              ? "Look up drill sizes, keyway dimensions and fit limits for fabrication and assembly."
              : "Zoek boormaten, spiebaanmaten en passingsgrenzen op voor fabricage en montage.")) ||
          (locale === "en"
            ? "Practical engineering knowledge and calculators for machine designers."
            : "Praktische engineeringkennis en rekentools voor machinebouwers.");
        const title = escape(rawTitle);
        const description = escape(rawDescription);
        let html = template
          .replace('<html lang="nl">', `<html lang="${locale}">`)
          .replace('content="nl_NL"', `content="${locale === "en" ? "en_GB" : "nl_NL"}"`)
          .replace('"inLanguage": "nl"', `"inLanguage": "${locale}"`)
          .replace(/<title>[\s\S]*?<\/title>/, "<title>" + title + "</title>");
        html = html
          .replace(
            /(<meta\s+(?:property|name)="(?:og:title|twitter:title)"\s+content=")[^"]*/g,
            "$1" + title,
          )
          .replace(
            /(<meta\s+(?:property|name)="(?:description|og:description|twitter:description)"\s+content=")[^"]*/g,
            "$1" + description,
          )
          .replace(
            /(<link rel="canonical" href=")[^"]*/,
            "$1" + SITE_URL + (route === "/" ? "" : route),
          )
          .replace(
            /(<meta property="og:url" content=")[^"]*/,
            "$1" + SITE_URL + (route === "/" ? "" : route),
          );
        const pageJsonLd = buildPageJsonLd({
          route,
          tool,
          article,
          rawTitle,
          rawDescription,
          shortTitle,
          locale,
        });
        html = html.replace(
          "</head>",
          `<script id="page-jsonld" type="application/ld+json">${pageJsonLd}</script>\n  </head>`,
        );
        html = html.replace("</head>", `${languageLinks(baseRoute)}\n</head>`);
        const destination = path.resolve(
          __dirname,
          route === "/" ? "dist/index.html" : "dist" + route + ".html",
        );
        fs.mkdirSync(path.dirname(destination), { recursive: true });
        fs.writeFileSync(destination, html);
      }
      const urlset = routes
        .map(
          (route) =>
            `  <url><loc>${SITE_URL}${route === "/" ? "" : route}</loc>${languageLinks(route.replace(/^\/en(?=\/|$)/, "") || "/", true)}</url>`,
        )
        .join("\n");
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlset}\n</urlset>\n`;

      const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;

      fs.writeFileSync(path.resolve(__dirname, "dist/sitemap.xml"), sitemap);
      fs.writeFileSync(path.resolve(__dirname, "dist/robots.txt"), robots);
      fs.writeFileSync(path.resolve(__dirname, "dist/llms.txt"), buildLlmsTxt());
    },
  };
}

/**
 * SEO-004 (audit, 17 sept 2026): mirrors src/lib/use-document-meta.ts's
 * client-side setPageJsonLd()/PageSchema shape so the same WebPage/
 * TechArticle/SoftwareApplication + BreadcrumbList block a crawler would see
 * after hydration is already present in the static HTML — a crawler that
 * doesn't execute JS still gets it. Keep the two in sync by hand: a Node
 * build script and a browser module can't share one function here (see the
 * `@/`-alias note on all-routes.ts imports above).
 */
function buildPageJsonLd({ route, tool, article, rawTitle, rawDescription, shortTitle, locale }) {
  const url = SITE_URL + route;
  let type = "WebPage";
  let extra;
  let breadcrumbs;
  if (tool) {
    type = "SoftwareApplication";
    extra = {
      applicationCategory: "EngineeringApplication",
      operatingSystem: "Any (web)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    };
    const section = SECTIONS.find((s) => s.id === tool.section);
    breadcrumbs = [{ name: "Mechify", path: "/" }];
    if (section) breadcrumbs.push({ name: section.label[locale], path: section.href });
  } else if (article) {
    type = "TechArticle";
    extra = {
      author: { "@type": "Organization", name: ARTICLE_AUTHOR },
      dateModified: article.reviewedDateIso,
      articleSection: CATEGORY_LABELS[article.category][locale],
    };
    breadcrumbs = [
      { name: "Mechify", path: "/" },
      { name: locale === "en" ? "Engineering topics" : "Engineeringtopics", path: "/topics" },
    ];
  }
  const page = {
    "@type": type,
    name: rawTitle,
    description: rawDescription,
    url,
    inLanguage: locale,
    isPartOf: { "@type": "WebSite", name: "Mechify", url: SITE_URL },
    ...extra,
  };
  let json;
  if (!breadcrumbs) {
    json = { "@context": "https://schema.org", ...page };
  } else {
    const crumbs = [...breadcrumbs, { name: shortTitle, path: route }];
    json = {
      "@context": "https://schema.org",
      "@graph": [
        page,
        {
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            item:
              SITE_URL +
              (locale === "en"
                ? "/en" + (c.path === "/" ? "" : c.path.replace(/^\/en/, ""))
                : c.path),
          })),
        },
      ],
    };
  }
  return JSON.stringify(json).replaceAll("</script", "<\\/script");
}

/**
 * AI-001 (audit, 17 sept 2026): /llms.txt used to resolve to the SPA shell
 * (content-type text/html, via the same catch-all rewrite removed for
 * P1.2) — a crawler requesting the conventional LLM information path got
 * the homepage. Generated from the same tool/article/section data the app
 * renders, so it can't drift, following the emerging llms.txt convention
 * (a short H1 + blockquote summary, then link sections).
 */
function buildLlmsTxt() {
  const lines = [
    "# Mechify",
    "",
    "> Engineering reference tools, calculators and articles for mechanical/machine-building engineers: fits and tolerances, sheet-metal bending, beams, fasteners, bearings, pneumatics and drive components.",
    "",
    `Canonical site: ${SITE_URL}/`,
    "",
    "## Source policy",
    "",
    "Mechify distinguishes standards tables, manufacturer/vendor data, physics-based calculations and practical design estimates. Standard and table data shows only recorded values — missing tabulated values are never silently interpolated. Estimate/heuristic models are explicitly labelled as indicative, with their assumptions and applicability limits shown alongside the result. See /about for the full source policy.",
    "",
  ];

  for (const section of SECTIONS) {
    lines.push(`## ${section.label.en}`, "");
    const sectionTools = TOOLS.filter((t) => t.section === section.id && t.status === "live");
    for (const tool of sectionTools) {
      lines.push(`- [${tool.title.en}](${SITE_URL}${toolHref(tool)}): ${tool.blurb.en}`);
    }
    lines.push("");
  }

  lines.push("## Engineering articles", "");
  for (const article of articles) {
    lines.push(`- [${article.title.en}](${SITE_URL}/topics/${article.slug}): ${article.intro.en}`);
  }
  lines.push("");

  lines.push(
    "## About",
    "",
    `- About Mechify: ${SITE_URL}/about`,
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    "- Contact: hello@mechify.nl",
    "",
  );

  return lines.join("\n");
}

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 8080,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 8081,
    strictPort: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  plugins: [tailwindcss(), viteReact(), sitemapPlugin()],
});
