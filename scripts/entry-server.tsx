import { prerender } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import { App } from "@/app";
import { LocaleProvider } from "@/lib/i18n/locale-context";

export { getAllRoutes } from "@/lib/all-routes";

/** Render every lazy boundary in place. The site's CSP blocks inline reveal scripts. */
export async function renderPage(url: string): Promise<string> {
  const english = /^\/en(?:\/|$)/.test(url);
  const errors: unknown[] = [];
  const { prelude, postponed } = await prerender(
    <LocaleProvider initialLocale={english ? "en" : "nl"}>
      <StaticRouter location={url} basename={english ? "/en" : "/"}>
        <App />
      </StaticRouter>
    </LocaleProvider>,
    {
      // Even completed boundaries can be split out if they exceed React's chunk size.
      progressiveChunkSize: Number.MAX_SAFE_INTEGER,
      signal: AbortSignal.timeout(20_000),
      onError(error) {
        errors.push(error);
      },
    },
  );
  if (errors.length) throw new AggregateError(errors, `Failed to prerender ${url}`);
  if (postponed) throw new Error(`Incomplete prerender for ${url}`);
  return new Response(prelude).text();
}
