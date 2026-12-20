import { useRef, useState } from "react";
import { ArrowUpRight, Drill, Factory, Nut, Ruler, Search, Wrench, X } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { PageShell } from "@/components/layout/page-shell";
import { WorkshopLookup } from "@/components/workshop-lookup";
import { tx, useLocale } from "@/lib/i18n/locale";
import { matchTools, toolHref, TOOLS } from "@/lib/tools";
import { useDocumentMeta } from "@/lib/use-document-meta";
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
    nl: "Fabricage",
    en: "Fabrication",
    icon: Factory,
    tasks: [
      task(
        "threads",
        "Welke boor heb ik nodig om te tappen?",
        "Which drill bit do I need for tapping?",
        "voorboren tapgat draad snijden tapboor boren tap drill threading",
      ),
      task(
        "keyways",
        "Hoe diep frees ik de spiebaan?",
        "How deep should I mill the keyway?",
        "frezen sleuf groefdiepte spiebanen milling slot keyseat",
      ),
      task(
        "seeger-grooves",
        "Hoe breed draai ik de borgveergroef?",
        "How wide should I cut the circlip groove?",
        "borgclip borgringgroef draaien snapring turning",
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
        "bearing-fits",
        "Welke passing past bij dit lager?",
        "Which fit suits this bearing?",
        "lagerzitting lagerhuis kogellager bearing seat housing",
      ),
      task(
        "o-ring-grooves",
        "Hoe diep moet de O-ringgroef zijn?",
        "How deep should the O-ring groove be?",
        "oring rubber afdichting seal gland",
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
        "units",
        "Hoe reken ik inch om naar millimeter?",
        "How do I convert inches to millimetres?",
        "duim inches mm naar conversie millimeters",
      ),
    ],
  },
];

function TaskDirectory() {
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const filtered = groups.map((group) => {
    const matches = matchTools(query, group.tasks);
    return { ...group, tasks: group.tasks.filter((item) => matches.includes(item)) };
  });
  const count = filtered.reduce((total, group) => total + group.tasks.length, 0);
  return (
    <section className="workshop-directory" aria-labelledby="workshop-tasks-title">
      <div className="workshop-directory-head">
        <h2 id="workshop-tasks-title">{tx(locale, "Zoek op taak", "Find a task")}</h2>
        <div className="workshop-directory-search">
          <Search size={18} aria-hidden />
          <input
            type="search"
            ref={input}
            aria-label={tx(locale, "Zoek in werkplaatstaken", "Search workshop tasks")}
            placeholder={tx(
              locale,
              "Bijv. borgveer, lager of inch",
              "Try circlip, bearing or inch",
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
      <p role="status" className={count ? "sr-only" : "workshop-directory-empty"}>
        {count
          ? count === 1
            ? tx(locale, "1 resultaat", "1 result")
            : tx(locale, `${count} resultaten`, `${count} results`)
          : tx(
              locale,
              "Geen taken gevonden. Probeer een andere zoekterm.",
              "No tasks found. Try another search term.",
            )}
      </p>
      <div className="workshop-tasks">
        {filtered.map(
          ({ tasks, icon: Icon, ...label }) =>
            tasks.length > 0 && (
              <section key={label.en}>
                <h3>
                  <Icon size={20} aria-hidden />
                  {label[locale]}
                </h3>
                {tasks.map((tool) => (
                  <Link key={tool.id} to={toolHref(tool)}>
                    {tool.question[locale]}
                    <ArrowUpRight size={17} aria-hidden />
                  </Link>
                ))}
              </section>
            ),
        )}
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
      "Zoek boormaten, spiebaanmaten en passingsgrenzen op voor fabricage en montage.",
      "Look up drill sizes, keyway dimensions and fit limits for fabrication and assembly.",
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
        <div className="workshop-page-head">
          <h1>{title}</h1>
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
        <TaskDirectory />
      </div>
    </PageShell>
  );
}
