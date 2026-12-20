import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Drill,
  Layers,
  DraftingCompass,
  Cog,
  History,
  Star,
  LayoutGrid,
  Nut,
  Ruler,
  Search,
  Wrench,
  X,
} from "lucide-react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { PageShell } from "@/components/layout/page-shell";
import { WorkshopLookup } from "@/components/workshop-lookup";
import { tx, useLocale } from "@/lib/i18n/locale";
import { matchTools, toolHref, TOOLS } from "@/lib/tools";
import { useDocumentMeta } from "@/lib/use-document-meta";
import { readFavorites } from "@/components/brand-ui";
import { threads } from "@/lib/calculators/design-tools";
import { THREAD_SIZES } from "@/lib/calculators/fasteners";
import { computeFit } from "@/lib/calculators/iso286";
import { THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { COMMON } from "@/lib/i18n/common";
import "./workshop.css";

const modes = [
  { id: "threads", nl: "Boren & tappen", en: "Drilling & tapping", icon: Drill },
  { id: "keyways", nl: "Spiebanen", en: "Keyways", icon: Nut },
  { id: "fits", nl: "Passingen", en: "Fits", icon: Ruler },
] as const;

function task(id: string, nl: string, en: string, aliases: string) {
  const tool = TOOLS.find((item) => item.id === id && item.status === "live");
  if (!tool) throw new Error(`Missing workshop tool: ${id}`);
  return { ...tool, question: { nl, en }, tags: [...tool.tags, nl, en, aliases] };
}

const groups = [
  {
    nl: "Montage",
    en: "Assembly",
    icon: Wrench,
    tasks: [
      task(
        "fasteners",
        "Welke sleutelmaat past op deze bout?",
        "Which wrench size fits this bolt?",
        "SW steeksleutel dopmaat aanhaalmoment bouten zeskant inbussleutel spanner allen key",
      ),
      task(
        "bolt-length",
        "Welke boutlengte en kopverzinking heb ik nodig?",
        "What bolt length and head recess do I need?",
        "boutlengte verzinken kop verzinking inbus counterbore recess",
      ),
      task(
        "bolted-joint",
        "Hoeveel klemkracht blijft er over?",
        "How much clamp force remains?",
        "voorspanning boutverbinding preload clamping",
      ),
    ],
  },
  {
    nl: "Verspanen",
    en: "Machining",
    icon: Drill,
    tasks: [
      task(
        "machining",
        "Welk toerental en welke voeding stel ik in?",
        "What spindle speed and feed should I set?",
        "snijsnelheid frezen draaien boren voeding rpm feed milling turning cutting speed",
      ),
      task(
        "threads",
        "Welke boor heb ik nodig om te tappen?",
        "Which drill bit do I need for tapping?",
        "voorboren tapgat draad snijden tapboor boren tap drill threading",
      ),
      task(
        "bolt-circle",
        "Waar boor ik de gaten op de steekcirkel?",
        "Where do I drill the bolt circle holes?",
        "pcd gatencirkel flens verdeling coordinaten flange coordinates bolt pattern",
      ),
      task(
        "taper",
        "Onder welke hoek draai ik de conus?",
        "What angle do I need to turn this taper?",
        "kegel coniciteit schuin hoek cone angle turning",
      ),
    ],
  },
  {
    nl: "Meten",
    en: "Measurement",
    icon: Ruler,
    tasks: [
      task(
        "fit-tolerances",
        "Welke grensmaten gelden voor as en gat?",
        "What are the shaft and hole limits?",
        "meten schuifmaat micrometer passing passingen perspassing caliper press fit",
      ),
      task(
        "thread-id",
        "Welke draad en spoed meet ik hier?",
        "Which thread and pitch am I measuring?",
        "fijne draad fijn tappen tapboor draad herkennen gasdraad identificatie fine pitch tapping identification",
      ),
      task(
        "units",
        "Hoe reken ik inch om naar millimeter?",
        "How do I convert inches to millimetres?",
        "duim inches mm naar conversie millimeters",
      ),
    ],
  },
  {
    nl: "Materialen",
    en: "Materials",
    icon: Layers,
    tasks: [
      task(
        "material-weight",
        "Hoe zwaar is deze plaat, as of buis?",
        "How heavy is this plate, shaft or tube?",
        "gewicht massa staal rvs aluminium dichtheid density steel stainless",
      ),
      task(
        "thermal-expansion",
        "Hoeveel zet dit onderdeel uit bij verwarming?",
        "How much will this part expand when heated?",
        "krimpen uitzetten temperatuur warmte shrink heat temperature",
      ),
      task(
        "edges",
        "Hoe kort mag de zetkant zijn?",
        "How short can the bent flange be?",
        "zetten kanten buigen plaatbuigen kantbank press brake bending",
      ),
    ],
  },
  {
    nl: "Machineonderdelen",
    en: "Machine parts",
    icon: Cog,
    tasks: [
      task(
        "keyways",
        "Hoe diep frees ik de spiebaan?",
        "How deep should I mill the keyway?",
        "frezen sleuf groefdiepte spiebanen milling slot keyseat",
      ),
      task(
        "bearing-fits",
        "Welke passing past bij dit lager?",
        "Which fit suits this bearing?",
        "lagerzitting lagerhuis kogellager bearing seat housing",
      ),
      task(
        "seeger-grooves",
        "Hoe breed draai ik de borgveergroef?",
        "How wide should I cut the circlip groove?",
        "borgclip borgringgroef draaien snapring turning",
      ),
      task(
        "o-ring-grooves",
        "Hoe diep moet de O-ringgroef zijn?",
        "How deep should the O-ring groove be?",
        "oring rubber afdichting seal gland",
      ),
    ],
  },
  {
    nl: "Tekeningen",
    en: "Drawings",
    icon: DraftingCompass,
    tasks: [
      task(
        "iso-2768",
        "Welke tolerantie geeft het titelblok aan?",
        "What tolerance does the title block specify?",
        "tekening afwijking maatvoering drawing deviation",
      ),
      task(
        "tolerance-stack",
        "Hoe groot kan de totale maatafwijking zijn?",
        "How far can the overall dimension vary?",
        "maatketen stapeling tolerantie keten stackup dimensional chain",
      ),
      task(
        "weld",
        "Welke a-maat heeft deze hoeklas nodig bij afschuiving?",
        "What throat size does this fillet weld need in shear?",
        "lasnaad a maat lassen weld throat",
      ),
    ],
  },
];

const allTasks = groups.flatMap((group) => group.tasks);
const views = [
  { id: "all", nl: "Alle taken", en: "All tasks", icon: LayoutGrid },
  { id: "favorites", nl: "Favorieten", en: "Favorites", icon: Star },
  { id: "recent", nl: "Recent", en: "Recent", icon: History },
] as const;
const recentKey = "mechify.workshop.recent";

function readRecent(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(recentKey) || "[]");
    if (Array.isArray(ids))
      return allTasks
        .map((t) => t.id)
        .filter((id) => ids.includes(id))
        .sort((a, b) => ids.indexOf(a) - ids.indexOf(b))
        .slice(0, 6);
  } catch {
    // The browser may block storage.
  }
  return [];
}

function presets(query: string) {
  const links = new Map<string, { label: string; search: string }>();
  const size = query.match(/^m\s*(\d{1,2})$/i)?.[1];
  if (size && THREAD_SIZES.some((s) => s === "M" + size)) {
    const label = "M" + size;
    links.set("fasteners", { label, search: "?m=" + label });
    if (threads.some(([d]) => String(d) === size)) {
      for (const id of ["threads", "bolt-length"])
        links.set(id, { label, search: "?thread=" + size });
    }
  }
  const fitQuery = query.match(
    /^[Øø]?\s*(\d{1,4}(?:[.,]\d{1,3})?)\s*(?:mm)?\s*H7(?:\s*\/\s*([a-z]\d{1,2}))?$/,
  );
  if (fitQuery) {
    const d = fitQuery[1].replace(",", ".");
    const fit = "H7/" + (fitQuery[2] ?? "h6");
    if (computeFit(Number(d), fit))
      links.set("fit-tolerances", {
        label: "Ø" + fitQuery[1] + " " + fit,
        search: "?" + new URLSearchParams({ d, fit }),
      });
  }
  const pipe = query.match(/^([gr])\s*(\d(?:\s*\/\s*\d)?)$/i);
  const metric = query.match(/^m\s*(\d{1,2})\s*[x×]\s*(\d(?:[.,]\d{1,3})?)$/i);
  const row = THREAD_CATALOG.find((row) => {
    if (pipe) return row.name === pipe[1].toUpperCase() + " " + pipe[2].replace(/\s/g, "");
    if (metric)
      return (
        (row.family === "coarse" || row.family === "fine") &&
        row.od === Number(metric[1]) &&
        row.pitch === Number(metric[2].replace(",", "."))
      );
    return false;
  });
  if (row)
    links.set("thread-id", {
      label: row.name,
      search:
        "?" +
        new URLSearchParams({
          od: String(row.od),
          unit: row.tpi ? "tpi" : "mm",
          pitch: String(row.tpi ?? row.pitch),
          shape: row.shape,
        }),
    });
  return links;
}

function TaskDirectory({
  title,
  mode,
  children,
}: {
  title: string;
  mode: (typeof modes)[number]["id"];
  children: ReactNode;
}) {
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<(typeof views)[number]["id"]>("all");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    function restore() {
      setFavorites(readFavorites());
      setRecent(readRecent());
    }
    restore();
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, []);
  function save(key: string, ids: string[]) {
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      setTemporary(true);
    }
  }
  function toggle(id: string) {
    const next = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];
    setFavorites(next);
    save("mechify.favorites", next);
  }
  function remember(id: string) {
    const next = [id, ...recent.filter((item) => item !== id)].slice(0, 6);
    setRecent(next);
    save(recentKey, next);
  }
  const term = query.trim();
  const direct = presets(term);
  const showLookup = !term && view === "all";
  const sections =
    view === "recent"
      ? [{ ...views[2], tasks: recent.flatMap((id) => allTasks.filter((t) => t.id === id)) }]
      : groups;
  const filtered = sections.map((group) => {
    const matches = matchTools(term, group.tasks);
    return {
      ...group,
      tasks: group.tasks.filter(
        (item) =>
          (view !== "favorites" || favorites.includes(item.id)) &&
          (direct.size
            ? direct.has(item.id)
            : matches.includes(item) ||
              [group.nl, group.en].some((label) => label.toLowerCase() === term.toLowerCase())),
      ),
    };
  });
  const count = filtered.reduce((total, group) => total + group.tasks.length, 0);
  const heading = tx(locale, "Zoek op taak", "Find a task");
  return (
    <section aria-label={heading}>
      <div className="workshop-directory-head">
        <h1>{title}</h1>
        <div className="workshop-directory-search">
          <Search size={20} aria-hidden />
          <input
            type="search"
            ref={input}
            aria-label={tx(locale, "Zoek in werkplaatstaken", "Search workshop tasks")}
            placeholder={tx(
              locale,
              "Zoek taak, M8, 25 H7 of G1/4",
              "Search tasks, M8, 25 H7 or G1/4",
            )}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label={tx(locale, "Wis zoekopdracht", "Clear search")}
              onClick={() => {
                input.current?.focus();
                setQuery("");
              }}
            >
              <X size={18} aria-hidden />
            </button>
          )}
        </div>
      </div>
      <div
        className="workshop-views"
        role="group"
        aria-label={tx(locale, "Takenfilter", "Task filter")}
      >
        {views.map(({ id, icon: Icon, ...label }) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
            <Icon size={17} aria-hidden />
            {label[locale]}
          </button>
        ))}
      </div>
      {showLookup && (
        <div
          onClickCapture={(event) => {
            if (event.target instanceof Element && event.target.closest("a"))
              remember(mode === "fits" ? "fit-tolerances" : mode);
          }}
        >
          {children}
        </div>
      )}
      <div className="workshop-directory">
        <h2>{heading}</h2>
        <p role="status" className={count ? "sr-only" : "workshop-directory-empty"}>
          {count
            ? count === 1
              ? tx(locale, "1 resultaat", "1 result")
              : tx(locale, `${count} resultaten`, `${count} results`)
            : term
              ? tx(
                  locale,
                  "Geen taken gevonden. Probeer een andere zoekterm.",
                  "No tasks found. Try another search term.",
                )
              : view === "favorites"
                ? tx(
                    locale,
                    "Gebruik de ster bij een taak om die hier te bewaren.",
                    "Select the star beside a task to save it here.",
                  )
                : tx(
                    locale,
                    "Open een taak om die hier terug te vinden.",
                    "Open a task to see it here.",
                  )}
        </p>
        <div className="workshop-tasks">
          {filtered.map(
            ({ tasks, icon: Icon, ...label }) =>
              tasks.length > 0 && (
                <section key={label.en}>
                  <h3>
                    <Icon size={26} aria-hidden />
                    {label[locale]}
                  </h3>
                  {tasks.map((tool) => {
                    const preset = direct.get(tool.id);
                    const favorite = favorites.includes(tool.id);
                    return (
                      <div key={tool.id} className="workshop-task">
                        <Link
                          to={toolHref(tool) + (preset?.search ?? "")}
                          onClick={() => remember(tool.id)}
                        >
                          <span>
                            {preset && <strong>{preset.label} · </strong>}
                            {tool.question[locale]}
                          </span>
                          <ArrowUpRight size={16} aria-hidden />
                        </Link>
                        <button
                          type="button"
                          aria-pressed={favorite}
                          aria-label={COMMON[locale].favoriteAria(tool.title[locale])}
                          onClick={() => toggle(tool.id)}
                        >
                          <Star size={18} aria-hidden fill={favorite ? "currentColor" : "none"} />
                        </button>
                      </div>
                    );
                  })}
                </section>
              ),
          )}
        </div>
        <p className="workshop-storage">
          {temporary
            ? tx(
                locale,
                "Opslag geblokkeerd. Wijzigingen zijn tijdelijk.",
                "Storage blocked. Changes are temporary.",
              )
            : tx(
                locale,
                "Je favorieten en de laatste zes geopende taken blijven in deze browser.",
                "Favorites and the last six tasks you opened are saved in this browser.",
              )}
        </p>
      </div>
    </section>
  );
}
export function Workshop() {
  const { locale } = useLocale();
  const title = tx(locale, "Werkplaats", "Workshop");
  useDocumentMeta(
    title,
    tx(
      locale,
      "Zoek boormaten en passingen op, herken schroefdraad en bereken boutlengte, toerental, voeding en steekcirkels.",
      "Look up drill sizes and fits, identify threads and calculate bolt lengths, spindle speeds, feeds and bolt circles.",
    ),
  );
  const [search] = useSearchParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const mode = search.get("mode") ?? "threads";
  const active = modes.find(({ id }) => id === mode);
  if (!active) {
    const next = new URLSearchParams(search);
    next.delete("mode");
    return <Navigate to={{ search: next.toString(), hash }} replace />;
  }

  return (
    <PageShell>
      <div className="wrap workshop-page">
        <TaskDirectory title={title} mode={active.id}>
          <div className="workshop-page-head">
            <h2>{tx(locale, "Snel opzoeken", "Quick lookup")}</h2>
            <div
              className="workshop-modes"
              role="group"
              aria-label={tx(locale, "Maat opzoeken", "Look up dimensions")}
            >
              {modes.map(({ id, icon: Icon, ...label }) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={mode === id}
                  onClick={() => {
                    const next = new URLSearchParams(search);
                    next.set("mode", id);
                    navigate({ search: next.toString(), hash }, { replace: true });
                  }}
                >
                  <Icon size={19} aria-hidden />
                  {label[locale]}
                </button>
              ))}
            </div>
          </div>
          <WorkshopLookup mode={active.id} />
        </TaskDirectory>
      </div>
    </PageShell>
  );
}
