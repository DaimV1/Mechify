import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Cog,
  Drill,
  Droplet,
  RulerDimensionLine,
  LayoutGrid,
  Nut,
  Ruler,
  Wrench,
  Search,
  Star,
  X,
} from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { PageShell } from "@/components/layout/page-shell";
import { WorkshopInputs } from "@/lib/workshop-session";
import { WorkshopBoltLength } from "@/components/workshop-bolt-length";
import { WorkshopLocking } from "@/components/workshop-locking";
import { WorkshopAssembly } from "@/components/workshop-assembly";
import { WorkshopRoughness } from "@/components/workshop-roughness";
import { WorkshopSpindle } from "@/components/workshop-spindle";
import { WorkshopLookup } from "@/components/workshop-lookup";
import {
  WorkshopTaper,
  WorkshopMeasureCheck,
  WorkshopFitLookup,
  WorkshopThreadSize,
} from "@/components/workshop-quick-check";
import { tx, useLocale } from "@/lib/i18n/locale";
import { THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { threads } from "@/lib/calculators/design-tools";
import { bandIndex, computeFit, HOLE_FIELDS, SHAFT_FIELDS } from "@/lib/calculators/iso286";
import { useDocumentMeta } from "@/lib/use-document-meta";
import "./workshop.css";

const groups = [
  {
    title: ["Boren & verspanen", "Drilling & machining"],
    cards: [
      {
        id: "threads",
        label: ["Boren & tappen", "Drilling & tapping"],
        detail: ["Welke boor pak ik?", "Which drill bit do I need?"],
        aliases: "tapgat tapboor draad boren threads snijtap vormtappen cutting form tap",
        icon: Drill,
      },
      {
        id: "rpm-drill",
        label: ["Toerental boren", "Drilling speed"],
        detail: [
          "Welk toerental stel ik in voor deze boor?",
          "What spindle speed should I set for this drill?",
        ],
        aliases: "voeding feed vc rpm snijsnelheid boren boor drill corodrill",
        icon: Drill,
      },
      {
        id: "rpm-mill",
        label: ["Toerental frezen", "Milling speed"],
        detail: [
          "Welk toerental stel ik in voor deze frees?",
          "What spindle speed should I set for this cutter?",
        ],
        aliases: "voeding feed vc rpm frees frezen snijsnelheid milling coromill",
        icon: Cog,
      },
      {
        id: "rpm-turn",
        label: ["Toerental draaien", "Turning speed"],
        detail: [
          "Welk toerental stel ik in op de draaibank?",
          "What spindle speed should I set on the lathe?",
        ],
        aliases: "voeding feed vc rpm draaien draaibank snijsnelheid turning lathe coroturn",
        icon: Cog,
      },
      {
        id: "taper",
        label: ["Conushoek", "Taper angle"],
        detail: ["Welke hoek stel ik in voor deze conus?", "What angle do I set for this taper?"],
        aliases: "draaibank coniciteit kegel hoek taper lathe",
        icon: Cog,
      },
    ],
  },
  {
    title: ["Meten & controleren", "Measurement & checks"],
    cards: [
      {
        id: "fits",
        label: ["Passingen", "Fits"],
        detail: ["Welke grensmaten gelden voor as en gat?", "What are the shaft and hole limits?"],
        aliases: "passing tolerantie iso h7 g6 boring as fit limits",
        icon: Ruler,
      },
      {
        id: "measure",
        label: ["Maat controleren", "Check a measurement"],
        detail: [
          "Valt mijn gemeten maat tussen de grenzen?",
          "Is my measured value within the limits?",
        ],
        aliases: "maat meten meetcontrole schuifmaat micrometer check tolerance caliper",
        icon: Ruler,
      },
      {
        id: "roughness",
        label: ["Ruwheid", "Surface roughness"],
        detail: ["Ligt mijn Ra of Rz boven de grens?", "Does my Ra or Rz exceed the limit?"],
        aliases: "oppervlakteruwheid ruwheidsmeting surface finish microinch µm",
        icon: Activity,
      },
    ],
  },
  {
    title: ["Machineonderdelen", "Machine parts"],
    cards: [
      {
        id: "thread-id",
        label: ["Draadmaat opzoeken", "Look up thread size"],
        detail: [
          "Welke diameter en spoed horen bij deze draad?",
          "What diameter and pitch does this thread have?",
        ],
        aliases: "draad draadsoort bsp bspp bspt npt unc unf gang schroefdraad thread pipe pitch",
        icon: Nut,
      },
      {
        id: "keyways",
        label: ["Spiebanen", "Keyways"],
        detail: [
          "Hoe breed en diep maak ik de groef?",
          "How wide and deep should I cut the keyway?",
        ],
        aliases: "spie spiebaan sleuf groefdiepte frees keyseat slot",
        icon: Nut,
      },
    ],
  },
  {
    title: ["Montage & assemblage", "Assembly & installation"],
    cards: [
      {
        id: "bolt-length",
        label: ["Boutlengte", "Bolt length"],
        detail: ["Welke lengte past bij deze plaatdiktes?", "Which length fits this plate stack?"],
        aliases:
          "bout moer borgmoer ring sluitring tapgat getapt gat inschroeflengte nut locknut washer tapped hole grip",
        icon: RulerDimensionLine,
      },
      {
        id: "locking",
        label: ["Borgen & smeren", "Locking & lubrication"],
        detail: [
          "Welke borging, afdichting of smering past hier?",
          "Which locking compound, sealant or lubricant fits?",
        ],
        aliases:
          "loctite 243 641 638 542 8009 schroefdraad lager bus fitting perslucht rvs vreten vet o-ring oring geleiding thk parker grease sleeve bearing seal anti-seize threadlocker",
        icon: Droplet,
      },
      {
        id: "assembly",
        label: ["Montage (proef)", "Assembly (pilot)"],
        detail: [
          "Welke sleutel of bit past en hoeveel kopruimte heb ik nodig?",
          "Which wrench or bit fits and how much head clearance do I need?",
        ],
        aliases: "bout sleutelmaat inbus dop bit zeskant bolt socket hex spanner 4017 4762",
        icon: Wrench,
      },
    ],
  },
] as const;

const cards = groups.flatMap(({ cards }) => [...cards]);
type Card = (typeof cards)[number];
const fieldsByTask: Record<Card["id"], string[]> = {
  threads: ["thread", "tapRef", "tapMethod"],
  "rpm-drill": ["drillD"],
  "rpm-mill": [],
  "rpm-turn": [],
  taper: [],
  fits: ["fitD", "fitSide", "fitClass", "fit"],
  measure: ["measureNominal", "measureClass", "assumed"],
  roughness: ["surface", "limit", "measured"],
  "thread-id": ["size"],
  keyways: ["keyD"],
  "bolt-length": [],
  locking: [],
  assembly: ["boltStandard", "boltSize"],
};
const defaults = ["threads", "keyways", "fits"] as const;
const storageKey = "mechify.workshop.quick-favorites.v1";
const max = 5;

function readSelection(): Card["id"][] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(raw)) {
      return Array.from(
        new Set(
          raw
            .map((id) => (id === "rpm" ? "rpm-drill" : id))
            .filter((id): id is Card["id"] => cards.some((card) => card.id === id)),
        ),
      ).slice(0, max);
    }
  } catch {
    // The browser may block storage.
  }
  return [];
}

function parseSearch(term: string) {
  const surface = /^r([az])\s*(\d{1,7}(?:[.,]\d{1,6})?)\s*(?:[µμu]m)?$/i.exec(term);
  if (surface) {
    const limit = surface[2].replace(",", ".");
    if (Number(limit) > 0)
      return {
        id: "roughness",
        fields: { surface: "R" + surface[1].toLowerCase(), limit, measured: "" },
      };
  }
  const thread = /^m\s*(\d{1,2})$/i.exec(term)?.[1];
  if (thread && threads.some(([diameter]) => String(diameter) === thread))
    return { id: "threads", fields: { thread, tapRef: "" } };
  const fitMatch =
    /^[øØ]?\s*(\d{1,4}(?:[.,]\d{1,6})?)\s*(?:mm)?\s*([A-Za-z]+\d{1,2})(?:\s*\/\s*([a-z]+\d{1,2}))?$/.exec(
      term,
    );
  if (fitMatch) {
    const fitD = fitMatch[1].replace(",", ".");
    const fitClass = fitMatch[2];
    const fitSide = HOLE_FIELDS.includes(fitClass)
      ? "hole"
      : SHAFT_FIELDS.includes(fitClass)
        ? "shaft"
        : "";
    const fit = fitMatch[3] ? fitClass + "/" + fitMatch[3] : "";
    if (fitSide && bandIndex(Number(fitD)) >= 0 && (!fit || computeFit(Number(fitD), fit)))
      return { id: "fits", fields: { fitD, fitClass, fitSide: fit ? "pair" : fitSide, fit } };
  }
  const pipe = /^([gr])\s*(\d(?:\s*\/\s*\d)?)$/i.exec(term);
  const metric = /^m\s*(\d{1,2})\s*[x×]\s*(\d(?:[.,]\d{1,3})?)$/i.exec(term);
  const row = THREAD_CATALOG.find((item) =>
    pipe
      ? item.name === pipe[1].toUpperCase() + " " + pipe[2].replace(/\s/g, "")
      : metric && item.name === "M" + metric[1] + " × " + Number(metric[2].replace(",", ".")),
  );
  if (row && metric) return { id: "threads", fields: { thread: String(row.od), tapRef: row.name } };
  if (row) return { id: "thread-id", fields: { size: row.name } };
  return null;
}

function QuickCard({ id, favorite = false }: { id: Card["id"]; favorite?: boolean }) {
  if (id === "bolt-length") return <WorkshopBoltLength />;
  if (id === "locking") return <WorkshopLocking />;
  if (id === "assembly") return <WorkshopAssembly favorite={favorite} />;
  if (id === "roughness") return <WorkshopRoughness />;
  if (id === "measure") return <WorkshopMeasureCheck />;
  if (id === "fits") return <WorkshopFitLookup favorite={favorite} />;
  if (id === "rpm-drill" || id === "rpm-mill" || id === "rpm-turn") {
    const operation = id === "rpm-drill" ? "drill" : id === "rpm-mill" ? "mill" : "turn";
    return <WorkshopSpindle key={id} operation={operation} />;
  }
  if (id === "taper") return <WorkshopTaper />;
  if (id === "thread-id") return <WorkshopThreadSize favorite={favorite} />;
  return <WorkshopLookup mode={id} favorite={favorite} />;
}

export function Workshop() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => tx(locale, nl, en);
  const local = (labels: readonly [string, string]) => labels[locale === "nl" ? 0 : 1];
  const title = t("Werkplaats", "Workshop");
  useDocumentMeta(
    title,
    t(
      "Zoek werkplaatsmaten op en zet je favoriete snelkaarten vast.",
      "Find workshop dimensions and pin your favorite quick cards.",
    ),
  );

  const [params, setParams] = useSearchParams();
  const [selection, setSelection] = useState<Card["id"][]>([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const restore = () => setSelection(readSelection());
    restore();
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) restore();
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const requestedMode = params.get("mode");
  const mode = cards.find(
    ({ id }) => id === (requestedMode === "rpm" ? "rpm-drill" : requestedMode),
  )?.id;
  const explicitView = params.get("view");
  const isFavorites =
    explicitView === "favorites" || (explicitView !== "all" && !mode && selection.length > 0);
  const activeFavorite = mode && selection.includes(mode) ? mode : selection[0];
  const active = isFavorites ? activeFavorite : mode;
  const task = useRef<HTMLDivElement>(null);
  const { state, key } = useLocation();
  const transferred = state?.workshopTransfer === true && !isFavorites;
  useEffect(() => {
    if (!transferred) return;
    if (query) setQuery("");
    else task.current?.scrollIntoView({ block: "center" });
  }, [transferred, query, key]);

  // A handoff URL contains only the destination. Remember the other cards' URL
  // fields as well as local inputs so a return to the source keeps the drawing.
  const [inputs] = useState(() => new Map(cards.map(({ id }) => [id, new Map<string, unknown>()])));
  // A new drawing or drill must never inherit an earlier reading or speed.
  // Normal card switches resume the current inputs instead.
  const transferKey = transferred ? key : null;
  const freshInputs = useMemo(
    () => (transferKey ? new Map<string, unknown>() : null),
    [transferKey],
  );
  const [remembered] = useState(() => new URLSearchParams());
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (freshInputs) inputs.set(active, freshInputs);
    for (const field of fieldsByTask[active]) {
      remembered.delete(field);
      for (const value of params.getAll(field)) remembered.append(field, value);
    }
  }, [active, params, remembered, inputs, freshInputs]);

  function nextParams() {
    const next = new URLSearchParams(params);
    for (const field of new Set(remembered.keys())) {
      next.delete(field);
      for (const value of remembered.getAll(field)) next.append(field, value);
    }
    return next;
  }

  function clearTask(next: URLSearchParams, id: Card["id"]) {
    for (const field of fieldsByTask[id]) next.delete(field);
    inputs.get(id)!.clear();
  }

  function reset(id: Card["id"]) {
    const next = nextParams();
    clearTask(next, id);
    startTransition(() => {
      setQuery("");
      setRevision((n) => n + 1);
      setParams(next, { replace: true, preventScrollReset: true });
    });
  }

  function renderTask(id: Card["id"], favorite = false) {
    return (
      <>
        <WorkshopInputs.Provider key={id + revision} value={freshInputs ?? inputs.get(id)!}>
          <QuickCard id={id} favorite={favorite} />
        </WorkshopInputs.Provider>
        <button className="workshop-action workshop-reset" type="button" onClick={() => reset(id)}>
          {t("Invoer herstellen", "Reset inputs")}
        </button>
      </>
    );
  }
  const term = query.trim().toLowerCase();
  const preset = parseSearch(query.trim());
  const filtered = groups.map((group) => ({
    ...group,
    items: group.cards.filter(
      (card) =>
        !term ||
        (preset
          ? card.id === preset.id
          : term
              .split(/\s+/)
              .every((part) =>
                [...group.title, ...card.label, ...card.detail, card.aliases]
                  .join(" ")
                  .toLowerCase()
                  .includes(part),
              )),
    ),
  }));
  function changeQuery(value: string) {
    setQuery(value);
    // Never leave an answer for the previous size under a new search.
    if (mode) {
      const next = new URLSearchParams(params);
      next.delete("mode");
      next.set("view", "all");
      setParams(next, { replace: true, preventScrollReset: true });
    }
  }
  function save(next: Card["id"][]) {
    setSelection(next);
    setMessage("");
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setMessage(
        t(
          "Opslag geblokkeerd. Wijzigingen zijn tijdelijk.",
          "Storage blocked. Changes are temporary.",
        ),
      );
    }
  }
  function toggle(id: Card["id"]) {
    if (selection.includes(id)) save(selection.filter((item) => item !== id));
    else if (selection.length < max) save([...selection, id]);
    else
      setMessage(
        t(
          "Je hebt al vijf favorieten. Verwijder er eerst één.",
          "You already have five favorites. Remove one first.",
        ),
      );
  }
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= selection.length) return;
    const next = [...selection];
    [next[index], next[target]] = [next[target], next[index]];
    save(next);
  }
  function changeView(nextView: "all" | "favorites") {
    const next = nextParams();
    next.set("view", nextView);
    next.delete("mode");
    setParams(next, { replace: true, preventScrollReset: true });
    setEditing(false);
    setMessage("");
  }
  function open(id: Card["id"], favorites: boolean) {
    const next = nextParams();
    next.set("view", favorites ? "favorites" : "all");
    const fields = !favorites && preset?.id === id ? Object.entries(preset.fields) : [];
    if (!favorites && mode === id && fields.every(([key, value]) => next.get(key) === value))
      next.delete("mode");
    else {
      if (fields.length) clearTask(next, id);
      next.set("mode", id);
      for (const [key, value] of fields) if (value !== undefined) next.set(key, value);
    }
    setParams(next, { replace: true, preventScrollReset: true });
  }
  function renderPin(card: Card) {
    return (
      <button
        type="button"
        className="workshop-pin"
        aria-label={t("Favoriet: ", "Favorite: ") + local(card.label)}
        aria-pressed={selection.includes(card.id)}
        onClick={() => toggle(card.id)}
      >
        <Star size={19} aria-hidden fill={selection.includes(card.id) ? "currentColor" : "none"} />
      </button>
    );
  }

  return (
    <PageShell>
      <div className="wrap workshop-page">
        <h1>{title}</h1>
        <div
          className="workshop-views"
          role="group"
          aria-label={t("Werkplaatsweergave", "Workshop view")}
        >
          <button type="button" aria-pressed={!isFavorites} onClick={() => changeView("all")}>
            <LayoutGrid size={18} aria-hidden />
            {t("Alle taken", "All tasks")}
          </button>
          <button type="button" aria-pressed={isFavorites} onClick={() => changeView("favorites")}>
            <Star size={18} aria-hidden />
            {t("Favorieten", "Favorites")}
          </button>
        </div>
        <p role="status" className={message ? "workshop-notice" : "sr-only"}>
          {message}
        </p>
        {isFavorites ? (
          <section aria-label={t("Snel opzoeken", "Quick lookup")}>
            <div className="workshop-fav-head">
              <h2>{t("Snel opzoeken", "Quick lookup")}</h2>
              <button
                type="button"
                className="workshop-action"
                ref={editButton}
                aria-expanded={editing}
                onClick={() => setEditing(!editing)}
              >
                {editing
                  ? t("Klaar", "Done")
                  : selection.length
                    ? t("Favorieten aanpassen", "Edit favorites")
                    : t("Kies je snelkaarten", "Choose quick cards")}
              </button>
            </div>
            {editing ? (
              <div className="workshop-editor">
                <p>
                  {t(
                    `${selection.length} van vijf gekozen. Je keuzes blijven in deze browser.`,
                    `${selection.length} of five selected. Choices stay in this browser.`,
                  )}
                </p>
                {selection.length === 0 && (
                  <button
                    className="workshop-action"
                    type="button"
                    onClick={() => save([...defaults])}
                  >
                    {t("Kies de drie startkaarten", "Select the three starter cards")}
                  </button>
                )}
                <ul>
                  {[
                    ...selection,
                    ...cards.map(({ id }) => id).filter((id) => !selection.includes(id)),
                  ].map((id) => {
                    const card = cards.find((item) => item.id === id)!;
                    const order = selection.indexOf(id);
                    return (
                      <li key={id} className="workshop-editor-row">
                        <label>
                          <input type="checkbox" checked={order >= 0} onChange={() => toggle(id)} />
                          {local(card.label)}
                        </label>
                        {order >= 0 && (
                          <div>
                            <button
                              className="workshop-pin"
                              type="button"
                              disabled={order === 0}
                              aria-label={t("Omhoog: ", "Move up: ") + local(card.label)}
                              onClick={() => move(order, -1)}
                            >
                              <ChevronUp size={18} aria-hidden />
                            </button>
                            <button
                              className="workshop-pin"
                              type="button"
                              disabled={order === selection.length - 1}
                              aria-label={t("Omlaag: ", "Move down: ") + local(card.label)}
                              onClick={() => move(order, 1)}
                            >
                              <ChevronDown size={18} aria-hidden />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <button
                  className="workshop-action"
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    editButton.current?.focus();
                  }}
                >
                  {t("Klaar met kiezen", "Finish choosing")}
                </button>
              </div>
            ) : activeFavorite ? (
              <>
                <div
                  className="workshop-modes"
                  role="group"
                  aria-label={t("Vastgezette snelkaarten", "Pinned quick cards")}
                >
                  {selection.map((id) => {
                    const card = cards.find((item) => item.id === id)!;
                    const Icon = card.icon;
                    return (
                      <button
                        type="button"
                        key={id}
                        aria-pressed={activeFavorite === id}
                        onClick={() => open(id, true)}
                      >
                        <Icon size={18} aria-hidden />
                        {local(card.label)}
                      </button>
                    );
                  })}
                </div>
                {renderTask(activeFavorite, true)}
              </>
            ) : (
              <p className="workshop-muted">
                {t(
                  "Zet de taken die je vaak gebruikt hier vast.",
                  "Pin the tasks you use often here.",
                )}
              </p>
            )}
          </section>
        ) : (
          <section aria-label={t("Zoek op taak", "Find a task")}>
            <div className="workshop-directory-search">
              <Search size={20} aria-hidden />
              <input
                ref={search}
                type="search"
                aria-label={t("Zoek in werkplaatstaken", "Search workshop tasks")}
                placeholder={t("Zoek taak, M8, 25 H7 of G1/4", "Search tasks, M8, 25 H7 or G1/4")}
                value={query}
                enterKeyHint="search"
                onChange={(event) => changeQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  const matches = filtered.flatMap((group) => group.items);
                  if (matches.length === 1) {
                    if (mode !== matches[0].id) open(matches[0].id, false);
                    event.currentTarget.blur();
                  }
                }}
              />
              {query && (
                <button
                  type="button"
                  aria-label={t("Wis zoekopdracht", "Clear search")}
                  onClick={() => {
                    changeQuery("");
                    search.current?.focus();
                  }}
                >
                  <X size={18} aria-hidden />
                </button>
              )}
            </div>
            {!filtered.some((group) => group.items.length) && (
              <p className="workshop-muted" role="status">
                {t(
                  "Geen snelkaarten gevonden. Probeer een andere zoekterm.",
                  "No quick cards found. Try another search term.",
                )}
              </p>
            )}
            {filtered.map(
              (group) =>
                group.items.length > 0 && (
                  <section key={group.title[1]} className="workshop-group">
                    <h2>{local(group.title)}</h2>
                    {group.items.map((card) => {
                      const active = mode === card.id;
                      const Icon = card.icon;
                      return (
                        <div
                          key={card.id}
                          className="workshop-task"
                          ref={active ? task : undefined}
                        >
                          <div className="workshop-task-line">
                            <button
                              type="button"
                              className="workshop-task-open"
                              aria-expanded={active}
                              onClick={() => open(card.id, false)}
                            >
                              <Icon size={21} aria-hidden />
                              <span>
                                <strong>{local(card.label)}</strong>
                                <small>{local(card.detail)}</small>
                              </span>
                              {active ? (
                                <ChevronUp size={18} aria-hidden />
                              ) : (
                                <ChevronDown size={18} aria-hidden />
                              )}
                            </button>
                            {renderPin(card)}
                          </div>
                          {active && renderTask(card.id)}
                        </div>
                      );
                    })}
                  </section>
                ),
            )}
          </section>
        )}
      </div>
    </PageShell>
  );
}
