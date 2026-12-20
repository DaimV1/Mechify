import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { machining, taper } from "@/lib/calculators/machining";
import {
  absoluteLimits,
  bandIndex,
  DISPUTED_P6_FIRST_BAND,
  HOLE_FIELDS,
  holeDeviationAt,
  SHAFT_FIELDS,
  shaftDeviationAt,
} from "@/lib/calculators/iso286";
import { NumInput } from "./calculators/calc-ui";

const options = {
  rpm: [
    ["d", "Diameter (mm)", "Diameter (mm)"],
    ["s", "Snijsnelheid (m/min)", "Cutting speed (m/min)"],
  ],
  taper: [
    ["large", "Grote diameter (mm)", "Large diameter (mm)"],
    ["small", "Kleine diameter (mm)", "Small diameter (mm)"],
    ["len", "Axiale lengte (mm)", "Axial length (mm)"],
  ],
} as const;

function decimal(raw: string | undefined) {
  const clean = raw?.trim().replace(",", ".") ?? "";
  return /^[+-]?(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(clean) && Number.isFinite(Number(clean))
    ? Number(clean)
    : null;
}

export function WorkshopQuickCheck({ mode }: { mode: keyof typeof options }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [values, setValues] = useState<Record<string, string>>({});
  const fields = options[mode];
  const parsed = fields.map(([key]) => decimal(values[key]));
  const [a, b, c] = parsed;
  const complete = fields.every(([key]) => !!values[key]?.trim());
  const rpm =
    mode === "rpm" && a !== null && b !== null ? machining(a, b, false, null, false) : null;
  const cone =
    mode === "taper" && a !== null && b !== null && c !== null ? taper(a, b, c, null) : null;
  const label = rpm
    ? t("Berekend toerental", "Calculated spindle speed")
    : cone
      ? t("Halve hoek ten opzichte van de as", "Half-angle to the axis")
      : "";
  const number = (n: number) =>
    new Intl.NumberFormat(t("nl-NL", "en-GB"), {
      maximumSignificantDigits: 5,
      useGrouping: false,
    }).format(n);
  const target = rpm
    ? "/calculators/machining?" + new URLSearchParams({ d: String(a), vc: String(b) })
    : cone
      ? "/calculators/taper?" +
        new URLSearchParams({ large: String(a), small: String(b), length: String(c) })
      : mode === "taper"
        ? "/calculators/taper"
        : "/calculators/machining";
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
          {rpm || cone ? (
            <>
              <strong>{rpm ? number(rpm.rpm) + " rpm" : number(cone!.half) + "°"}</strong>
              <p>{label}</p>
            </>
          ) : (
            <p>
              {complete
                ? t("Controleer de ingevoerde waarden.", "Check the entered values.")
                : t(
                    "Vul de velden in om het resultaat te zien.",
                    "Enter the values to see the result.",
                  )}
            </p>
          )}
        </div>
        {mode === "taper" && (
          <p>
            {t(
              "Totale tophoek is tweemaal de getoonde hoek.",
              "The included angle is twice the displayed angle.",
            )}
          </p>
        )}
        <Link to={target}>
          {t("Open volledige tool", "Open full calculator")} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

function workshopFitLimits(nominalNumber: number | null, grade: string) {
  const band = nominalNumber === null ? -1 : bandIndex(nominalNumber);
  const disputed =
    (grade === "p6" && band === 0 && DISPUTED_P6_FIRST_BAND) ||
    (nominalNumber !== null &&
      nominalNumber > 400 &&
      ["F8", "G7", "d9", "f7", "g6"].includes(grade));
  const hole =
    band >= 0 && !disputed && HOLE_FIELDS.includes(grade) ? holeDeviationAt(grade, band) : null;
  const shaft =
    band >= 0 && !disputed && SHAFT_FIELDS.includes(grade) ? shaftDeviationAt(grade, band) : null;
  if (nominalNumber === null) return null;
  if (hole) return absoluteLimits(nominalNumber, hole.ES, hole.EI);
  if (shaft) return absoluteLimits(nominalNumber, shaft.es, shaft.ei);
  return null;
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
  const href =
    "/tools/fit-tolerances" +
    (validNominal
      ? "?" +
        new URLSearchParams({
          d: String(nominal),
          ...(params.get("fit")?.split("/")[0] === grade && params.get("fit")
            ? { fit: params.get("fit")! }
            : {}),
        })
      : "");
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
        <Link to={href}>
          {t("Open de passingentool", "Open the fits tool")} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

export function WorkshopMeasureCheck() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [manual, setManual] = useState(false);
  const [nominalInput, setNominalInput] = useState("");
  const [nominalNumber, setNominalNumber] = useState<number | null>(null);
  const [measured, setMeasured] = useState("");
  const [grade, setGrade] = useState("");
  const measuredNumber = decimal(measured);
  const validMeasured = measuredNumber !== null && measuredNumber > 0;
  const ready = validMeasured && Boolean(grade);
  const rounded = validMeasured ? Math.round(measuredNumber) : 0;
  const suggested = bandIndex(rounded) >= 0 ? rounded : null;
  const enteredNominal = decimal(nominalInput);
  const validEnteredNominal = enteredNominal !== null && bandIndex(enteredNominal) >= 0;
  const showManual = manual || suggested === null;
  const band = nominalNumber === null ? -1 : bandIndex(nominalNumber);
  function confirmNominal(value: number) {
    setNominalNumber(value);
    setNominalInput(String(value));
    setManual(false);
  }
  function changeNominal() {
    setNominalInput(String(nominalNumber ?? suggested ?? ""));
    setNominalNumber(null);
    setManual(true);
  }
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
  const result =
    limits && validMeasured
      ? nm(measuredNumber) < nm(limits.min)
        ? t("Onder de ondergrens", "Below the lower limit")
        : nm(measuredNumber) > nm(limits.max)
          ? t("Boven de bovengrens", "Above the upper limit")
          : t("Binnen grensmaten", "Within limits")
      : null;
  const hint =
    measured.trim() && !validMeasured
      ? t("Vul een geldige gemeten diameter in.", "Enter a valid measured diameter.")
      : !ready
        ? t(
            "Vul de gemeten maat in en kies de tolerantieklasse.",
            "Enter the measured size and select the tolerance class.",
          )
        : nominalNumber === null
          ? t(
              "Bevestig eerst de nominale maat op de tekening.",
              "Confirm the nominal size from the drawing first.",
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
              onChange={(value) => {
                setMeasured(value);
                setNominalNumber(null);
              }}
              aria-invalid={Boolean(measured.trim()) && !validMeasured}
            />
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-check-grade">{t("Tolerantieklasse", "Tolerance class")}</label>
            <select
              id="workshop-check-grade"
              value={grade}
              onChange={(event) => {
                setGrade(event.target.value);
                setNominalNumber(null);
              }}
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
        {ready && (
          <div className="workshop-nominal">
            {nominalNumber !== null ? (
              <div className="workshop-nominal-actions">
                <p>
                  {t("Nominale maat", "Nominal size")}:{" "}
                  <strong>
                    Ø
                    {nominalNumber.toLocaleString(locale, {
                      useGrouping: false,
                      maximumFractionDigits: 6,
                    })}{" "}
                    mm
                  </strong>
                </p>
                <button type="button" className="workshop-action" onClick={changeNominal}>
                  {t("Wijzig maat", "Change size")}
                </button>
              </div>
            ) : showManual ? (
              <>
                <div className="workshop-lookup__field">
                  <label htmlFor="workshop-check-nominal">
                    {t("Nominale maat (mm)", "Nominal size (mm)")}
                  </label>
                  <NumInput
                    id="workshop-check-nominal"
                    value={nominalInput}
                    onChange={setNominalInput}
                    aria-invalid={Boolean(nominalInput.trim()) && !validEnteredNominal}
                  />
                </div>
                <div className="workshop-nominal-actions">
                  <button
                    type="button"
                    className="workshop-action"
                    disabled={!validEnteredNominal}
                    onClick={() => {
                      if (validEnteredNominal) confirmNominal(enteredNominal);
                    }}
                  >
                    {t("Bevestig nominale maat", "Confirm nominal size")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  {t(
                    "Voorstel, controleer op de tekening:",
                    "Suggestion, check against the drawing:",
                  )}
                </p>
                <div className="workshop-nominal-actions">
                  <button
                    type="button"
                    className="workshop-action"
                    onClick={() => confirmNominal(suggested)}
                  >
                    {t("Bevestig", "Confirm")} Ø{suggested} mm
                  </button>
                  <button type="button" className="workshop-action" onClick={changeNominal}>
                    {t("Andere maat", "Different size")}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        <div role="status" aria-atomic="true" className="workshop-check-result">
          {result ? <strong>{result}</strong> : <p>{hint}</p>}
          {limits && (
            <p>
              {t("Grensmaten", "Limits")}: {format(limits.min)} – {format(limits.max)} mm
            </p>
          )}
        </div>
        <p>
          {t("Maatcontrole zonder meetonzekerheid.", "Size check without measurement uncertainty.")}
        </p>
        <Link
          to={
            "/tools/fit-tolerances" +
            (band >= 0 ? "?" + new URLSearchParams({ d: String(nominalNumber) }) : "")
          }
        >
          {t("Open de passingentool", "Open the fits tool")} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

export function WorkshopThreadSize({ favorite }: { favorite: boolean }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [params, setParams] = useSearchParams();
  const row = THREAD_CATALOG.find(({ name }) => name === params.get("size"));
  const format = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 3 });
  const href = row
    ? "/calculators/thread-id?" +
      new URLSearchParams({
        od: String(row.od),
        pitch: String(row.tpi ?? row.pitch),
        unit: row.tpi ? "tpi" : "mm",
        shape: row.shape,
      })
    : "/calculators/thread-id";

  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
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
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div role="status" aria-atomic="true" className="workshop-check-result">
          {row ? (
            <>
              <strong>{row.tpi ? row.tpi + " TPI" : format(row.pitch) + " mm"}</strong>
              <p>
                {t("Spoed", "Pitch")} · {t("Nominale buiten-Ø", "Nominal outside Ø")}{" "}
                {format(row.od)} mm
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
        <Link to={href}>
          {t("Herken onbekende draad", "Identify an unknown thread")}{" "}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
