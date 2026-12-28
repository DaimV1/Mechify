import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { PageShell } from "@/components/layout/page-shell";
import { Eyebrow, ToolTile, readFavorites } from "@/components/brand-ui";
import { recognizeTask } from "@/lib/task-search";
import { matchTools } from "@/lib/tools";
import { useDocumentMeta } from "@/lib/use-document-meta";
import { tx, useLocale } from "@/lib/i18n/locale";
export function Toolkit() {
  const { locale } = useLocale();
  useDocumentMeta(
    tx(locale, "Engineeringtoolkit", "Engineering toolkit"),
    tx(
      locale,
      "De complete Mechify-toolkit: toleranties, verbindingen, aandrijvingen, sterkteberekeningen en CAD.",
      "The complete Mechify toolkit: tolerances, connections, drives, strength calculations and CAD.",
    ),
  );
  const [search] = useSearchParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  // Keep the active edit synchronous while React Router updates the shareable URL.
  const [draft, setDraft] = useState<string | null>(null);
  const [, refresh] = useState(0);
  const query = draft ?? search.get("q") ?? "",
    category = search.get("categorie") || "Alle",
    favorites = search.get("favorieten") === "1";
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    try {
      window.localStorage.getItem("mechify.favorites");
    } catch {
      setBlocked(true);
    }
  }, []);
  const categories: Record<string, string> = {
    Alle: tx(locale, "Alle", "All"),
    tools: tx(locale, "Maatvoering & verbindingen", "Dimensions & connections"),
    calculators: tx(locale, "Rekenmodules", "Calculators"),
    cad: tx(locale, "CAD & naslag", "CAD & reference"),
  };
  function update(key: string, v: string) {
    const next = new URLSearchParams(search);
    if (v) next.set(key, v);
    else next.delete(key);
    navigate({ search: next.toString(), hash }, { replace: true });
  }
  const favoriteLabel = tx(locale, "Mijn favorieten", "My favorites");
  const match = recognizeTask(query);
  const list = matchTools(query).filter(
    (t) =>
      (category === "Alle" || t.section === category) &&
      (!favorites || readFavorites().includes(t.id)),
  );
  return (
    <PageShell>
      <section className="wrap page-intro toolkit-intro">
        <Eyebrow>{tx(locale, "JE DIGITALE WERKBANK", "YOUR DIGITAL WORKBENCH")}</Eyebrow>
        <h1>
          {tx(locale, "De engineering", "The engineering")} <span>toolkit.</span>
        </h1>
        <p>
          {tx(
            locale,
            "Van passing tot aandrijving. Direct antwoord, met de berekening erbij.",
            "From fit to drive. A direct answer, with the calculation alongside it.",
          )}
        </p>
      </section>
      <section className="wrap listing toolkit-list">
        {blocked && (
          <p role="status">
            {tx(
              locale,
              "Opslag geblokkeerd. Tijdelijke favorieten vervallen bij herladen of wisselen van taal.",
              "Storage blocked. Temporary favorites are lost on reload or language change.",
            )}
          </p>
        )}
        <div className="search-row">
          <label className="search">
            <Search size={20} aria-hidden />
            <span className="sr-only">{tx(locale, "Zoek tools", "Search tools")}</span>
            <input
              type="search"
              value={query}
              placeholder={tx(locale, "Zoek tool of norm…", "Tool or standard…")}
              onChange={(e) => {
                setDraft(e.target.value);
                update("q", e.target.value);
              }}
              onBlur={() => setDraft(null)}
            />
          </label>
          <button
            className="filter-favorite"
            title={favoriteLabel}
            aria-pressed={favorites}
            onClick={() => update("favorieten", favorites ? "" : "1")}
          >
            ☆ <span>{favoriteLabel}</span>
          </button>
        </div>
        <div className="filters" role="group" aria-label={tx(locale, "Categorie", "Category")}>
          {Object.entries(categories).map(([id, label]) => (
            <button
              key={id}
              aria-pressed={category === id}
              onClick={() => update("categorie", id === "Alle" ? "" : id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="listing-meta mono">
          <span role="status">
            {list.length} {list.length === 1 ? "tool" : "tools"}
          </span>
          <button
            onClick={() => {
              setDraft(null);
              navigate({ search: "", hash }, { replace: true });
            }}
          >
            {tx(locale, "Wis filters", "Clear filters")} ↺
          </button>
        </div>
        <div className="tool-grid full-grid">
          {list.length ? (
            list.map((t) => (
              <ToolTile
                key={t.id}
                tool={t}
                fields={match?.toolkit[t.id]}
                onFavorite={() => refresh((n) => n + 1)}
              />
            ))
          ) : (
            <div className="empty">
              {favorites && (
                <button className="filter-favorite" onClick={() => update("favorieten", "")}>
                  {tx(locale, "Toon ook andere tools", "Show non-favorites")}
                </button>
              )}
              <span>⌕</span>
              <h2>
                {tx(
                  locale,
                  `Geen ${favorites ? "favorieten" : "resultaten"} gevonden.`,
                  `No ${favorites ? "favorites" : "results"} found.`,
                )}
              </h2>
              <p>
                {tx(
                  locale,
                  "Probeer een andere zoekterm of wis de filters.",
                  "Try a different search term or clear the filters.",
                )}
              </p>
            </div>
          )}
        </div>
        <p className="local-note">
          {tx(
            locale,
            "Favorieten blijven bij beschikbare opslag in deze browser. Zoekopdracht en filters zijn deelbaar via de URL.",
            "Favorites stay here if browser storage is available. Search and filters are shareable via the URL.",
          )}{" "}
          <Link to="/tables">
            {tx(locale, "Bekijk ook de referentietabellen", "Also see the reference tables")} ↗
          </Link>
        </p>
      </section>
    </PageShell>
  );
}
