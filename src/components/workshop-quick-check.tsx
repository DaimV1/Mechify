import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { identifyThread, THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { drawingLimits } from "@/lib/calculators/measurement";
import { taper } from "@/lib/calculators/machining";
import { bandIndex, FITS, HOLE_FIELDS, SHAFT_FIELDS } from "@/lib/calculators/iso286";
import { NumInput } from "./calculators/calc-ui";

const taperFields = [
  ["large", "Grote diameter (mm)", "Large diameter (mm)"],
  ["small", "Kleine diameter (mm)", "Small diameter (mm)"],
  ["len", "Axiale lengte (mm)", "Axial length (mm)"],
] as const;

function decimal(raw: string | undefined) {
  const clean = raw?.trim().replace(",", ".") ?? "";
  return /^[+-]?(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(clean) && Number.isFinite(Number(clean))
    ? Number(clean)
    : null;
}

export function WorkshopTaper() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [values, setValues] = useState<Record<string, string>>({});
  const fields = taperFields;
  const parsed = fields.map(([key]) => {
    const n = decimal(values[key]);
    return n !== null && n <= 1e6 && (key === "small" ? n >= 0 : n > 0) ? n : null;
  });
  const [a, b, c] = parsed;
  const complete = fields.every(([key]) => !!values[key]?.trim());
  const cone = a !== null && b !== null && c !== null ? taper(a, b, c, null) : null;
  const number = (n: number) =>
    new Intl.NumberFormat(t("nl-NL", "en-GB"), {
      maximumSignificantDigits: 5,
      useGrouping: false,
    }).format(n);
  const target =
    "/calculators/taper?" +
    new URLSearchParams({ large: String(a), small: String(b), length: String(c) });
  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          {fields.map(([key, nl, en], index) => (
            <div className="workshop-lookup__field" key={key}>
              <label htmlFor={"workshop-check-" + key}>{t(nl, en)}</label>
              <NumInput
                id={"workshop-check-" + key}
                value={values[key] ?? ""}
                aria-invalid={Boolean(values[key]?.trim()) && parsed[index] === null}
                onChange={(value) => setValues((before) => ({ ...before, [key]: value }))}
              />
            </div>
          ))}
        </div>
        <div role="status" aria-atomic="true" className="workshop-check-result">
          {cone ? (
            <>
              <strong>{number(cone.half)}°</strong>
              <p>{t("Halve hoek ten opzichte van de as", "Half-angle to the axis")}</p>
              <p>
                {t("Tophoek", "Included angle")}: {number(cone.full)}°
              </p>
            </>
          ) : (
            <p>
              {complete
                ? t(
                    "Grote Ø > kleine Ø ≥ 0. Lengte > 0. Max. 1 000 000 mm en 6 decimalen.",
                    "Large Ø > small Ø ≥ 0. Length > 0. Max 1 000 000 mm and 6 decimal places.",
                  )
                : t(
                    "Vul de velden in om het resultaat te zien.",
                    "Enter the values to see the result.",
                  )}
            </p>
          )}
        </div>
        <p>
          {t(
            "Controleer vanaf welke richting de schaal van je machine meet.",
            "Check how your machine’s angle scale is referenced.",
          )}
        </p>
        {cone && (
          <Link to={target}>
            {t("Open volledige tool", "Open full calculator")} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}

function workshopFitLimits(nominalNumber: number | null, grade: string) {
  return nominalNumber !== null ? (drawingLimits(grade, nominalNumber)?.[0] ?? null) : null;
}

function measurementLink(mode: string, nominal: number | null, value?: number, assumed = false) {
  if (nominal === null || !drawingLimits(mode, nominal)) return null;
  const query = new URLSearchParams({ mode, d: String(nominal) });
  if (value !== undefined) query.set("value", String(value));
  if (assumed) query.set("assumed", "1");
  return "/calculators/measurement?" + query;
}

export function WorkshopFitLookup({ favorite }: { favorite: boolean }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [params, setParams] = useSearchParams();
  const side = params.get("fitSide") ?? (params.has("fit") ? "hole" : "");
  const grade =
    params.get("fitClass") ?? (side === "hole" ? params.get("fit")?.split("/")[0] : "") ?? "";
  const classes = side === "hole" ? HOLE_FIELDS : side === "shaft" ? SHAFT_FIELDS : [];
  const validGrade = classes.includes(grade);
  const raw = params.get("fitD") ?? "";
  const nominal = decimal(raw);
  const validNominal = nominal !== null && bandIndex(nominal) >= 0;
  const limits = validGrade ? workshopFitLimits(nominal, grade) : null;
  const format = (n: number) =>
    n.toLocaleString(locale, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 6,
      useGrouping: false,
    });
  // Keep the requested pair explicit. A single grade has no unique mating part.
  const pair = FITS.find((f) => f.id === params.get("fit") && f.hole === grade);
  const shaftLimits = pair && workshopFitLimits(nominal, pair.shaft);
  const example =
    pair ??
    FITS.find((f) => f.id === "H7/h6" && grade === "H7" && workshopFitLimits(nominal, f.shaft)) ??
    FITS.find(
      (f) =>
        (f.shaft === grade || f.hole === grade) &&
        workshopFitLimits(nominal, f.hole) &&
        workshopFitLimits(nominal, f.shaft),
    );
  const href =
    limits && example && (!pair || shaftLimits)
      ? "/tools/fit-tolerances?" + new URLSearchParams({ d: String(nominal), fit: example.id })
      : null;
  const pairHref = pair && shaftLimits && measurementLink(pair.id, nominal);
  function update(patch: Record<string, string>) {
    // Read the latest browser URL: rapid input and selection events can be
    // dispatched before React renders the preceding URL update.
    const next = new URLSearchParams(window.location.search);
    next.set("mode", "fits");
    if (favorite) next.set("view", "favorites");
    Object.entries(patch).forEach(([key, value]) => next.set(key, value));
    setParams(next, { replace: true, preventScrollReset: true });
  }
  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          <div
            className="workshop-lookup__choices workshop-lookup__fits"
            role="group"
            aria-label={t("As of gat", "Shaft or hole")}
          >
            {(["shaft", "hole"] as const).map((part) => (
              <button
                key={part}
                type="button"
                aria-pressed={side === part}
                onClick={() => {
                  if (part !== side) update({ fitSide: part, fitClass: "", fit: "" });
                }}
              >
                {part === "shaft" ? t("As", "Shaft") : t("Gat", "Hole")}
              </button>
            ))}
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-fit-nominal">
              {t("Nominale maat (mm)", "Nominal size (mm)")}
            </label>
            <NumInput
              id="workshop-fit-nominal"
              value={raw}
              onChange={(value) => update({ fitD: value })}
              aria-invalid={Boolean(raw.trim()) && !validNominal}
            />
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-fit-grade">{t("Tolerantieklasse", "Tolerance class")}</label>
            <select
              id="workshop-fit-grade"
              value={validGrade ? grade : ""}
              disabled={classes.length === 0}
              onChange={(event) => update({ fitClass: event.target.value, fit: "" })}
            >
              <option value="">{t("Kies een klasse", "Choose a class")}</option>
              {classes.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div role="status" aria-atomic="true" className="workshop-check-result">
          {limits ? (
            <>
              <strong>
                {format(limits.min)} – {format(limits.max)} mm
              </strong>
              <p>
                {t("Grensmaten", "Limits")} ·{" "}
                {side === "shaft" ? t("As", "Shaft") : t("Gat", "Hole")} Ø
                {nominal?.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 6 })}{" "}
                {grade}
              </p>
              {pair &&
                (shaftLimits ? (
                  <>
                    <strong>
                      {format(shaftLimits.min)} – {format(shaftLimits.max)} mm
                    </strong>
                    <p>
                      {t("Grensmaten · As", "Limits · Shaft")} {pair.shaft}
                    </p>
                  </>
                ) : (
                  <p>
                    {t("Geen betrouwbare asgrenzen voor", "No reliable shaft limits for")}{" "}
                    {pair.shaft}.
                  </p>
                ))}
            </>
          ) : (
            <p>
              {raw.trim() && !validNominal
                ? t(
                    "Geen beschikbare maatband. Controleer de nominale diameter.",
                    "No size band available. Check the nominal diameter.",
                  )
                : validNominal && validGrade
                  ? t(
                      "Geen betrouwbare grensmaten voor deze combinatie. Controleer de normtabel.",
                      "No reliable limits for this combination. Check the standards table.",
                    )
                  : t(
                      "Kies as of gat, vul de nominale maat in en kies een klasse.",
                      "Choose shaft or hole, enter the nominal size and select a class.",
                    )}
            </p>
          )}
        </div>
        {pairHref && (
          <Link className="workshop-card-handoff" to={pairHref}>
            {t("Controleer gat en as", "Check hole and shaft")} · {pair?.id}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        )}
        {!pairHref && limits && nominal !== null && (
          <Link
            className="workshop-card-handoff"
            to={
              "/workshop?" +
              new URLSearchParams({
                mode: "measure",
                view: "all",
                measureNominal: String(nominal),
                measureClass: grade,
              })
            }
          >
            {t("Controleer een gemeten maat", "Check a measured size")}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        )}
        {href && example && (
          <Link to={href}>
            {t("Open de passingentool", "Open the fits tool")} ·{" "}
            {!pair && t("voorbeeld ", "example ")}
            {example.id} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function WorkshopMeasureCheck() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [params] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const [manualNominal, setManualNominal] = useState<string | null>(() => {
    const input = decimal(params.get("measureNominal") ?? undefined);
    return input !== null && bandIndex(input) >= 0 ? String(input) : null;
  });
  const [measured, setMeasured] = useState("");
  const [grade, setGrade] = useState(() => {
    const input = params.get("measureClass") ?? "";
    return HOLE_FIELDS.includes(input) || SHAFT_FIELDS.includes(input) ? input : "";
  });
  const measuredNumber = decimal(measured);
  const validMeasured = measuredNumber !== null && measuredNumber > 0 && measuredNumber <= 1e6;
  const ready = validMeasured && Boolean(grade);
  const rounded = validMeasured ? Math.round(measuredNumber) : 0;
  const suggested = bandIndex(rounded) >= 0 ? rounded : null;
  const assumed = manualNominal === null && suggested !== null;
  const nominalNumber = manualNominal === null ? suggested : decimal(manualNominal);
  const showEditor = editing || nominalNumber === null;
  const band = nominalNumber === null ? -1 : bandIndex(nominalNumber);
  const limits = workshopFitLimits(nominalNumber, grade);
  // Work in integer nanometres for comparisons with the six-decimal input.
  // This preserves inclusive boundaries and half-micrometre class values.
  const nm = (mm: number) => Math.round(mm * 1_000_000);
  const format = (mm: number) =>
    (nm(mm) / 1_000_000).toLocaleString(locale, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 6,
      useGrouping: false,
    });
  const missed =
    limits && validMeasured
      ? nm(measuredNumber) < nm(limits.min)
        ? nm(measuredNumber) - nm(limits.min)
        : nm(measuredNumber) > nm(limits.max)
          ? nm(measuredNumber) - nm(limits.max)
          : 0
      : 0;
  const result =
    limits && validMeasured
      ? missed < 0
        ? t("Onder de ondergrens", "Below the lower limit")
        : missed > 0
          ? t("Boven de bovengrens", "Above the upper limit")
          : t("Binnen grensmaten", "Within limits")
      : null;
  const detail =
    result && validMeasured && measurementLink(grade, nominalNumber, measuredNumber, assumed);
  const hint =
    measured.trim() && !validMeasured
      ? t("Vul een geldige gemeten diameter in.", "Enter a valid measured diameter.")
      : !ready
        ? t(
            "Vul de gemeten maat in en kies de tolerantieklasse.",
            "Enter the measured size and select the tolerance class.",
          )
        : band < 0
          ? t(
              "Vul de nominale maat van de tekening in.",
              "Enter the nominal size from the drawing.",
            )
          : t(
              "Geen betrouwbare grensmaten voor deze combinatie. Controleer de normtabel.",
              "No reliable limits for this combination. Check the standards table.",
            );
  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-check-measured">
              {t("Gemeten maat (mm)", "Measured size (mm)")}
            </label>
            <NumInput
              id="workshop-check-measured"
              value={measured}
              onChange={setMeasured}
              aria-invalid={Boolean(measured.trim()) && !validMeasured}
            />
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-check-grade">{t("Tolerantieklasse", "Tolerance class")}</label>
            <select
              id="workshop-check-grade"
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
            >
              <option value="">{t("Kies een klasse", "Choose a class")}</option>
              <optgroup label={t("Gat", "Hole")}>
                {HOLE_FIELDS.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t("As", "Shaft")}>
                {SHAFT_FIELDS.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>
        {(ready || (manualNominal !== null && Boolean(grade))) && (
          <div className="workshop-nominal">
            <div className="workshop-nominal-actions">
              <p>
                {assumed
                  ? t("Aangenomen nominale maat", "Assumed nominal size")
                  : t("Nominale maat", "Nominal size")}
                :{" "}
                <strong>
                  {band >= 0 && nominalNumber !== null
                    ? "Ø" +
                      nominalNumber.toLocaleString(locale, {
                        useGrouping: false,
                        maximumFractionDigits: 6,
                      }) +
                      " mm"
                    : "—"}
                </strong>
              </p>
              {!showEditor && (
                <button type="button" className="workshop-action" onClick={() => setEditing(true)}>
                  {t("Wijzig maat", "Change size")}
                </button>
              )}
            </div>
            {showEditor && (
              <>
                <div className="workshop-lookup__field">
                  <label htmlFor="workshop-check-nominal">
                    {t("Nominale maat (mm)", "Nominal size (mm)")}
                  </label>
                  <NumInput
                    id="workshop-check-nominal"
                    value={manualNominal ?? String(suggested ?? "")}
                    onChange={setManualNominal}
                    aria-invalid={Boolean(manualNominal?.trim()) && band < 0}
                  />
                </div>
                <div className="workshop-nominal-actions">
                  {band >= 0 && (
                    <button
                      type="button"
                      className="workshop-action"
                      onClick={() => setEditing(false)}
                    >
                      {t("Klaar", "Done")}
                    </button>
                  )}
                  {manualNominal !== null && suggested !== null && (
                    <button
                      type="button"
                      className="workshop-action"
                      onClick={() => {
                        setManualNominal(null);
                        setEditing(false);
                      }}
                    >
                      {t("Gebruik schatting", "Use estimate")}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
        <div role="status" aria-atomic="true" className="workshop-check-result">
          {result ? (
            <strong>
              {assumed && t("Indicatie · ", "Estimate · ")}
              {result}
            </strong>
          ) : (
            <p>{hint}</p>
          )}
          {missed !== 0 && (
            <p>
              {(Math.abs(missed) / 1000).toLocaleString(locale, {
                maximumFractionDigits: 3,
                useGrouping: false,
              })}{" "}
              µm{" "}
              {missed < 0
                ? t("onder de ondergrens", "below the lower limit")
                : t("boven de bovengrens", "above the upper limit")}
            </p>
          )}
          {result && assumed && (
            <p>
              {t("Op basis van aangenomen Ø", "Based on assumed Ø")}
              {nominalNumber?.toLocaleString(locale, { useGrouping: false })} mm.{" "}
              {t("Controleer de tekening.", "Check the drawing.")}
            </p>
          )}
          {limits && (
            <p>
              {t("Grensmaten", "Limits")}: {format(limits.min)} – {format(limits.max)} mm
            </p>
          )}
        </div>
        <p>
          {t("Maatcontrole zonder meetonzekerheid.", "Size check without measurement uncertainty.")}
        </p>
        {detail && (
          <Link to={detail}>
            {t("Bekijk tolerantiezone en meetonzekerheid", "View tolerance zone and uncertainty")}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function WorkshopThreadSize({ favorite }: { favorite: boolean }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [params, setParams] = useSearchParams();
  const [unknown, setUnknown] = useState(false);
  const [outside, setOutside] = useState("");
  const [pitch, setPitch] = useState("");
  const [unit, setUnit] = useState("mm");
  const [shape, setShape] = useState("unknown");
  const row = THREAD_CATALOG.find(({ name }) => name === params.get("size"));
  const format = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 3 });
  const od = decimal(outside);
  const measuredPitch = decimal(pitch);
  const matches =
    unknown && od !== null && measuredPitch !== null
      ? identifyThread(od, measuredPitch, unit, shape)
      : null;
  const href = row
    ? "/calculators/thread-id?" +
      new URLSearchParams({
        od: String(row.od),
        pitch: String(row.tpi ?? row.pitch),
        unit: row.tpi ? "tpi" : "mm",
        shape: row.shape,
      })
    : null;
  const detailedHref = unknown
    ? matches && od !== null && measuredPitch !== null
      ? "/calculators/thread-id?" +
        new URLSearchParams({ od: String(od), pitch: String(measuredPitch), unit, shape })
      : null
    : href;

  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div
          className="workshop-lookup__choices workshop-lookup__fits workshop-spindle-source"
          role="group"
          aria-label={t("Draad opzoeken of meten", "Look up or measure thread")}
        >
          <button type="button" aria-pressed={!unknown} onClick={() => setUnknown(false)}>
            {t("Bekende maat", "Known size")}
          </button>
          <button type="button" aria-pressed={unknown} onClick={() => setUnknown(true)}>
            {t("Buitendraad meten", "Measure external thread")}
          </button>
        </div>
        {unknown ? (
          <div className="workshop-check-inputs workshop-thread-measure">
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-thread-outside">
                {t("Buiten-Ø (mm)", "Outside Ø (mm)")}
              </label>
              <NumInput
                id="workshop-thread-outside"
                value={outside}
                onChange={setOutside}
                aria-invalid={Boolean(outside.trim()) && (od === null || od <= 0)}
              />
            </div>
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-thread-unit">{t("Eenheid spoed", "Pitch unit")}</label>
              <select
                id="workshop-thread-unit"
                value={unit}
                onChange={(event) => {
                  setUnit(event.target.value);
                  setPitch("");
                }}
              >
                <option value="mm">mm</option>
                <option value="tpi">TPI</option>
              </select>
            </div>
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-thread-pitch">
                {unit === "mm"
                  ? t("Spoed (mm)", "Pitch (mm)")
                  : t("Gangen per inch (TPI)", "Threads per inch (TPI)")}
              </label>
              <NumInput
                id="workshop-thread-pitch"
                value={pitch}
                onChange={setPitch}
                aria-invalid={
                  Boolean(pitch.trim()) && (measuredPitch === null || measuredPitch <= 0)
                }
              />
            </div>
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-thread-shape">{t("Draadvorm", "Thread shape")}</label>
              <select
                id="workshop-thread-shape"
                value={shape}
                onChange={(event) => setShape(event.target.value)}
              >
                <option value="unknown">{t("Onbekend", "Unknown")}</option>
                <option value="straight">{t("Cilindrisch", "Parallel")}</option>
                <option value="taper">{t("Conisch", "Tapered")}</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-thread-reference">
              {t("Bekende draadmaat", "Known thread size")}
            </label>
            <select
              id="workshop-thread-reference"
              value={row?.name ?? ""}
              onChange={(event) => {
                const next = new URLSearchParams(params);
                if (event.target.value) next.set("size", event.target.value);
                else next.delete("size");
                next.set("mode", "thread-id");
                if (favorite) next.set("view", "favorites");
                setParams(next, { replace: true, preventScrollReset: true });
              }}
            >
              <option value="">{t("Kies een maat", "Choose a size")}</option>
              {THREAD_CATALOG.map((item) => (
                <option key={item.name} value={item.name}>
                  {locale === "nl" ? item.name.replace(".", ",") : item.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div role="status" aria-atomic="true" className="workshop-check-result">
          {unknown ? (
            matches ? (
              matches.length > 0 ? (
                <>
                  <strong>{t("Mogelijke matches", "Possible matches")}</strong>
                  <ul className="workshop-thread-matches">
                    {matches.map((candidate) => (
                      <li key={candidate.name}>
                        {locale === "nl" ? candidate.name.replace(".", ",") : candidate.name} ·{" "}
                        {candidate.shape === "straight"
                          ? t("cilindrisch", "parallel")
                          : t("conisch", "tapered")}
                      </li>
                    ))}
                  </ul>
                  <p>
                    {t(
                      "Indicatie, geen bevestiging. Controleer het profiel en de specificatie.",
                      "Indicative only. Check the profile and specification.",
                    )}
                  </p>
                </>
              ) : (
                <p>
                  {t(
                    "Geen match in de tabel. Controleer meting, eenheid en vorm.",
                    "No table match. Check the measurement, unit and shape.",
                  )}
                </p>
              )
            ) : (
              <p>
                {t(
                  "Vul een positieve buiten-Ø en spoed in.",
                  "Enter a positive outside diameter and pitch.",
                )}
              </p>
            )
          ) : row ? (
            <>
              <strong>{row.tpi ? format(row.tpi) + " TPI" : format(row.pitch) + " mm"}</strong>
              <p>
                {row.tpi
                  ? t("Spoed ≈ ", "Pitch ≈ ") + format(row.pitch) + " mm · "
                  : t("Spoed · ", "Pitch · ")}
                {t("Referentie-Ø", "Reference Ø")} {format(row.od)} mm
              </p>
              <p>
                {row.shape === "straight" ? t("Cilindrisch", "Parallel") : t("Conisch", "Tapered")}{" "}
                ·{" "}
                {row.family === "coarse" || row.family === "fine"
                  ? t("Metrisch", "Metric")
                  : row.family}
              </p>
            </>
          ) : (
            <p>
              {t(
                "Kies een maat om diameter en spoed te zien.",
                "Choose a size to see its diameter and pitch.",
              )}
            </p>
          )}
        </div>
        {((unknown && shape !== "straight") || (!unknown && row?.shape === "taper")) && (
          <p>
            {t(
              "Conische draad? Meet de buiten-Ø bij de vierde volle gang vanaf het uiteinde.",
              "Tapered thread? Measure the outside diameter at the fourth full thread from the end.",
            )}
          </p>
        )}
        {(unknown || row?.shape === "taper") && (
          <a
            href="https://cambridge.swagelok.com/downloads/webcatalogs/EN/ms-13-77.pdf#page=7"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Meetmethode (Swagelok)", "Measurement method (Swagelok)")}
          </a>
        )}
        {detailedHref && (
          <Link to={detailedHref}>
            {t("Open draadgegevens", "Open thread reference")} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}
