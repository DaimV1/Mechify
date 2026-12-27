import { type ReactNode, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { threads } from "@/lib/calculators/design-tools";
import { THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { lookupKeyway } from "@/lib/calculators/keyway";
import { useLocale } from "@/lib/i18n/locale-context";
import { parseDimension } from "@/lib/calculators/measurement";
import { NumInput } from "./calculators/calc-ui";
import { WorkshopDrawing } from "./workshop-drawing";
import "./workshop-lookup.css";

type Mode = "threads" | "keyways";
const metricTaps = THREAD_CATALOG.filter(
  (item) => item.family === "coarse" || item.family === "fine",
);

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
  const [diameter, setDiameter] = useState(search.get("keyD") ?? "20");
  function update(fields: Record<string, string>) {
    const next = new URLSearchParams(window.location.search);
    next.set("mode", mode);
    if (favorite) next.set("view", "favorites");
    Object.entries(fields).forEach(([key, value]) => next.set(key, value));
    setSearch(next, { replace: true, preventScrollReset: true });
  }
  const size = search.get("thread") ?? "8";
  const tapRef = search.get("tapRef");
  const tap = metricTaps.find((item) =>
    tapRef ? item.name === tapRef : item.family === "coarse" && String(item.od) === size,
  );
  const method = search.get("tapMethod") ?? "cut";
  const isFormTap = method === "form";
  let drawing: ReactNode;
  let rows: [string, string][] = [];
  let error = "";
  let diameterError = false;
  let note = "",
    href = "",
    action = "";

  if (mode === "threads") {
    const coarse = tap?.family === "coarse" ? threads.find(([d]) => d === tap.od) : null;
    if (method !== "cut" && !isFormTap) {
      error = t("Kies snijtap of vormtap.", "Choose cutting or form tap.");
    } else if (isFormTap) {
      error = t(
        "Gebruik de voorboormaat van jouw vormtappenfabrikant. De snijtapmaat geldt hier niet.",
        "Use the pre-drill size from your form tap maker. Cutting tap sizes do not apply.",
      );
    } else if (tap?.drill) {
      rows = [
        [t("Tapboor Ø", "Tap drill Ø"), fmt(tap.drill)],
        ...(coarse
          ? [[t("Doorgang Ø · middel", "Clearance Ø · medium"), fmt(coarse[3])] as [string, string]]
          : []),
        [t("Spoed", "Pitch"), fmt(tap.pitch)],
      ];
      if (coarse) {
        drawing = (
          <WorkshopDrawing
            mode="threads"
            size={"M" + tap.od}
            drill={tap.drill}
            clearance={coarse[3]}
            pitch={tap.pitch}
          />
        );
        href = "/calculators/threads?thread=" + tap.od;
        action = t("Ingrijplengte en verzinking", "Engagement and countersink");
      } else {
        href =
          "/calculators/thread-id?" +
          new URLSearchParams({
            od: String(tap.od),
            pitch: String(tap.pitch),
            unit: "mm",
            shape: "straight",
          });
        action = t("Open draadgegevens", "Open thread reference");
      }
    } else error = t("Kies een draadmaat.", "Select a thread size.");
  } else {
    const d = parseDimension(diameter);
    const key = lookupKeyway(d);
    if (key) {
      const { b, h, t1, t2 } = key;
      rows = [
        [t("Groefbreedte b", "Keyway width b"), fmt(b)],
        [t("Asgroefdiepte t₁", "Shaft keyway depth t₁"), fmt(t1)],
        [t("Naafgroefdiepte t₂", "Hub keyway depth t₂"), fmt(t2)],
        [t("Spie b × h", "Key b × h"), b + " × " + h],
      ];
      drawing = <WorkshopDrawing mode="keyways" d={d} b={b} h={h} t1={t1} t2={t2} />;
      href = "/tools/keyways?d=" + d;
      action = t("Spiebaan en toleranties", "Keyway and tolerances");
      note = t(
        `DIN 6885-1 · as-Ø >${key.over} t/m ${key.to} mm. Nominale maten. Controleer groeftoleranties op de tekening.`,
        `DIN 6885-1 · shaft Ø >${key.over} up to ${key.to} mm. Nominal sizes. Check drawing for keyway tolerances.`,
      );
    } else {
      diameterError = true;
      error = t(
        "Vul een maat boven 6 t/m 110 mm in (maximaal 6 decimalen).",
        "Enter a size above 6 up to 110 mm (up to 6 decimal places).",
      );
    }
  }

  return (
    <div className={drawing ? "workshop-lookup" : "workshop-lookup workshop-lookup--compact"}>
      <div className="workshop-lookup__panel">
        {mode !== "threads" && (
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-diameter">{t("Asdiameter", "Shaft diameter")} (mm)</label>
            <NumInput
              id="workshop-diameter"
              value={diameter}
              aria-invalid={diameterError}
              aria-describedby={diameterError ? "workshop-result" : undefined}
              onChange={(keyD) => {
                setDiameter(keyD);
                update({ keyD });
              }}
            />
          </div>
        )}
        {mode === "threads" && (
          <>
            <div
              className="workshop-lookup__choices workshop-lookup__fits workshop-spindle-source"
              role="group"
              aria-label={t("Soort tap", "Tap type")}
            >
              <button
                type="button"
                aria-pressed={method === "cut"}
                onClick={() => update({ tapMethod: "cut" })}
              >
                {t("Snijtap", "Cutting tap")}
              </button>
              <button
                type="button"
                aria-pressed={isFormTap}
                onClick={() => update({ tapMethod: "form" })}
              >
                {t("Vormtap", "Form tap")}
              </button>
            </div>
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-thread">{t("Draadmaat", "Thread size")}</label>
              <select
                id="workshop-thread"
                value={tap ? (tap.family === "coarse" ? String(tap.od) : tap.name) : ""}
                onChange={(event) => {
                  const value = event.target.value;
                  update(/^\d+$/.test(value) ? { thread: value, tapRef: "" } : { tapRef: value });
                }}
              >
                {!tap && (
                  <option value="" disabled>
                    {t("Kies een maat", "Choose a size")}
                  </option>
                )}
                <optgroup label={t("Metrisch grof", "Metric coarse")}>
                  {metricTaps
                    .filter((item) => item.family === "coarse")
                    .map((item) => (
                      <option key={item.name} value={item.od}>
                        {locale === "nl" ? item.name.replace(".", ",") : item.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label={t("Metrisch fijn", "Metric fine")}>
                  {metricTaps
                    .filter((item) => item.family === "fine")
                    .map((item) => (
                      <option key={item.name} value={item.name}>
                        {locale === "nl" ? item.name.replace(".", ",") : item.name}
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>
          </>
        )}
        <div role="status" id="workshop-result" aria-atomic="true">
          {error ? (
            <p className="workshop-lookup__error">{error}</p>
          ) : (
            <dl>
              {rows.map(([name, value], i) => (
                <div
                  key={name}
                  className={
                    mode === "keyways" && (i === 1 || i === 2) ? "workshop-depth" : undefined
                  }
                >
                  <dt>{name}</dt>
                  <dd>
                    {value} <small>mm</small>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {mode === "threads" && method === "cut" && tap?.drill && (
          <Link
            className="workshop-card-handoff"
            state={{ workshopTransfer: true }}
            to={"/workshop?mode=rpm-drill&drillD=" + tap.drill}
          >
            {t("Bereken boortoerental", "Calculate drilling speed")} · Ø{fmt(tap.drill)} mm
            <span aria-hidden="true">→</span>
          </Link>
        )}
        {mode === "threads" && !isFormTap && (
          <a
            href="https://voelkel.com/en/product-info/instructions-for-use/tap-drill-size-chart"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("VÖLKEL: tapboortabel en uitleg", "VÖLKEL: tap drill chart and guidance")}
          </a>
        )}
        {href && (
          <>
            {note && <p>{note}</p>}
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
