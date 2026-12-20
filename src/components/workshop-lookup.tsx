import { type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { threads } from "@/lib/calculators/design-tools";
import { absoluteLimits, computeFit } from "@/lib/calculators/iso286";
import { lookupKeyway } from "@/lib/calculators/keyway";
import { useLocale } from "@/lib/i18n/locale-context";
import { NumInput, parseWholeMm } from "./calculators/calc-ui";
import { WorkshopDrawing } from "./workshop-drawing";
import "./workshop-lookup.css";

type Mode = "threads" | "keyways" | "fits";
const fits = ["H7/g6", "H7/h6"];

export function WorkshopLookup({ mode, favorite = false }: { mode: Mode; favorite?: boolean }) {
  return <Lookup key={mode} mode={mode} favorite={favorite} />;
}

function Lookup({ mode, favorite }: { mode: Mode; favorite: boolean }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const fmt = (n: number, precision = 0) =>
    n.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
      minimumFractionDigits: precision,
      maximumFractionDigits: 3,
    });
  const [search, setSearch] = useSearchParams();
  const keyway = mode === "keyways";
  const diameterKey = keyway ? "keyD" : "fitD";
  const diameter = search.get(diameterKey) ?? (keyway ? "20" : "25");
  function update(key: string, value: string) {
    const next = new URLSearchParams(search);
    next.set("mode", mode);
    if (favorite) next.set("view", "favorites");
    next.set(key, value);
    setSearch(next, { replace: true, preventScrollReset: true });
  }

  const size = search.get("thread") ?? "8";
  const fit = search.get("fit") ?? fits[0];
  const choices = mode === "threads" ? threads.map(([d]) => "M" + d) : fits;
  const label = keyway
    ? t("Asdiameter", "Shaft diameter")
    : t("Nominale diameter", "Nominal diameter");
  let drawing: ReactNode;
  let rows: [string, string][] = [];
  let error = "";
  let diameterError = false;
  let note = "",
    href = "",
    action = "";

  if (mode === "threads") {
    const row = threads.find(([d]) => String(d) === size);
    if (row) {
      const [, pitch, drill, clearance] = row;
      rows = [
        [t("Tapboor Ø", "Tap drill Ø"), fmt(drill)],
        [t("Doorgang Ø · middel", "Clearance Ø · medium"), fmt(clearance)],
        [t("Spoed", "Pitch"), fmt(pitch)],
      ];
      drawing = (
        <WorkshopDrawing
          mode="threads"
          size={"M" + size}
          drill={drill}
          clearance={clearance}
          pitch={pitch}
        />
      );
      href = "/calculators/threads?thread=" + size;
      action = t("Ingrijplengte en verzinking", "Engagement and countersink");
      note = t(
        "Alleen voor snijtappen met grove metrische draad. Gebruik voor vormtappen de tabel van de fabrikant.",
        "Metric coarse cutting taps only. For forming taps, use the manufacturer's chart.",
      );
    } else error = t("Kies een draadmaat.", "Select a thread size.");
  } else if (keyway) {
    const parsed = parseWholeMm(diameter);
    const d = parsed.status === "ok" ? parsed.mm : NaN;
    const key = lookupKeyway(d);
    if (key) {
      const { b, h, t1, t2 } = key;
      rows = [
        [t("Spie b × h", "Key b × h"), b + " × " + h],
        [t("Asdiepte t₁", "Shaft depth t₁"), fmt(t1)],
        [t("Naafdiepte t₂", "Hub depth t₂"), fmt(t2)],
      ];
      drawing = <WorkshopDrawing mode="keyways" d={d} b={b} h={h} t1={t1} t2={t2} />;
      href = "/tools/keyways?d=" + d;
      action = t("Spiebaan en toleranties", "Keyway and tolerances");
      note = t(
        "Nominale maten voor een massieve as. Controleer toleranties en sterkte apart.",
        "Nominal dimensions for a solid shaft. Check tolerances and strength separately.",
      );
    } else {
      diameterError = true;
      error = t(
        "Vul een geheel getal van 7 t/m 110 mm in.",
        "Enter a whole number from 7 to 110 mm.",
      );
    }
  } else {
    // Limit the nominal size to micrometre resolution so limits display without rounding.
    const d = /^\d+(?:[.,]\d{1,3})?$/.test(diameter.trim())
      ? Number(diameter.replace(",", "."))
      : NaN;
    diameterError = !(d > 3 && d <= 50);
    const result = !diameterError && fits.includes(fit) ? computeFit(d, fit) : null;
    if (result) {
      const hole = absoluteLimits(d, result.ES, result.EI);
      const shaft = absoluteLimits(d, result.es, result.ei);
      const range = ({ min, max }: typeof hole) => fmt(min, 3) + " – " + fmt(max, 3);
      rows = [
        [t("Boring", "Bore") + " H7", range(hole)],
        [t("As", "Shaft") + " " + result.fit.shaft, range(shaft)],
      ];
      drawing = <WorkshopDrawing mode="fits" d={d} fit={fit} hole={hole} shaft={shaft} />;
      href = "/tools/fit-tolerances?" + new URLSearchParams({ d: String(d), fit });
      action = t("Speling en afwijkingen", "Clearance and deviations");
      note = t(
        "ISO 286 · Onder- en bovengrens. Geen goed- of afkeur van een meting.",
        "ISO 286 · Lower and upper limits only. No inspection verdict.",
      );
    } else
      error = diameterError
        ? t(
            "Vul meer dan 3 t/m 50 mm in, met maximaal 3 decimalen.",
            "Enter more than 3 and up to 50 mm, with at most 3 decimal places.",
          )
        : t("Kies een passing.", "Select a fit.");
  }

  return (
    <div className="workshop-lookup">
      <div className="workshop-lookup__panel">
        {mode !== "threads" && (
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-diameter">{label} (mm)</label>
            <NumInput
              id="workshop-diameter"
              value={diameter}
              aria-invalid={diameterError}
              aria-describedby={diameterError ? "workshop-result" : undefined}
              onChange={(v) => update(diameterKey, v)}
            />
          </div>
        )}
        {mode === "threads" ? (
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-thread">{t("Draadmaat", "Thread size")}</label>
            <select
              id="workshop-thread"
              value={choices.includes("M" + size) ? size : ""}
              onChange={(event) => update("thread", event.target.value)}
            >
              {!choices.includes("M" + size) && (
                <option value="" disabled>
                  {t("Kies een maat", "Choose a size")}
                </option>
              )}
              {choices.map((choice) => (
                <option key={choice} value={choice.slice(1)}>
                  {choice}
                </option>
              ))}
            </select>
          </div>
        ) : (
          !keyway && (
            <div
              className="workshop-lookup__choices workshop-lookup__fits"
              role="group"
              aria-label={t("Passing", "Fit")}
            >
              {choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={choice === fit}
                  onClick={() => update("fit", choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
          )
        )}
        <div role="status" id="workshop-result" aria-atomic="true">
          {error ? (
            <p className="workshop-lookup__error">{error}</p>
          ) : (
            <dl>
              {rows.map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    {value} <small>mm</small>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {href && (
          <>
            <p>{note}</p>
            <Link to={href}>
              {action} <span aria-hidden="true">→</span>
            </Link>
          </>
        )}
      </div>
      {drawing && (
        <details className="workshop-lookup__drawing">
          <summary>{t("Bekijk de schets", "View drawing")}</summary>
          {drawing}
        </details>
      )}
    </div>
  );
}
