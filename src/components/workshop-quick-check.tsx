import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { machining, taper } from "@/lib/calculators/machining";
import { NumInput } from "./calculators/calc-ui";

const options = {
  rpm: [
    ["d", "Diameter (mm)", "Diameter (mm)"],
    ["s", "Snijsnelheid (m/min)", "Cutting speed (m/min)"],
  ],
  measure: [
    ["value", "Gemeten maat (mm)", "Measured value (mm)"],
    ["lower", "Ondergrens (mm)", "Lower limit (mm)"],
    ["upper", "Bovengrens (mm)", "Upper limit (mm)"],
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
  const hasLimits = mode === "measure" && a !== null && b !== null && c !== null && b <= c;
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
        : mode === "measure"
          ? "/tools/fit-tolerances"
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
          ) : hasLimits ? (
            <>
              <strong>
                {a >= b && a <= c
                  ? t("Binnen grensmaten", "Within limits")
                  : t("Buiten grensmaten", "Outside limits")}
              </strong>
              <p>
                {values.value} mm · {values.lower}–{values.upper} mm
              </p>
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
        {mode === "measure" && (
          <p>
            {t(
              "Vergelijkt de ingevoerde waarden, zonder meetonzekerheid.",
              "Compares the entered values without measurement uncertainty.",
            )}
          </p>
        )}
        {mode === "taper" && (
          <p>
            {t(
              "Totale tophoek is tweemaal de getoonde hoek.",
              "The included angle is twice the displayed angle.",
            )}
          </p>
        )}
        <Link to={target}>
          {mode === "measure"
            ? t("Open de passingentool", "Open the fits tool")
            : t("Open volledige tool", "Open full calculator")}{" "}
          <span aria-hidden="true">→</span>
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
