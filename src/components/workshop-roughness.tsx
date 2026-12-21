import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { tx, useLocale } from "@/lib/i18n/locale";
import { roughness, roughnessInput } from "@/lib/calculators/roughness";
import { NumInput } from "./calculators/calc-ui";

export function WorkshopRoughness() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => tx(locale, nl, en);
  const [params, setParams] = useSearchParams();
  const [values, setValues] = useState(params);
  const param = values.get("surface") ?? "Ra";
  const limit = values.get("limit") ?? "";
  const measured = values.get("measured") ?? "";
  const high = roughnessInput(limit);
  const reading = measured.trim() ? roughnessInput(measured) : null;
  const result = roughness(param, "um", high, reading);
  const fields = new URLSearchParams({ param, limit: String(high) });
  if (reading !== null) fields.set("measured", String(reading));
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    for (const field of ["surface", "limit", "measured"]) {
      if (values.has(field)) next.set(field, values.get(field)!);
    }
    if (key === "surface") {
      next.delete("limit");
      next.delete("measured");
    }
    next.set(key, value);
    setValues(next);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const format = (n: number) =>
    n.toLocaleString(locale, { maximumSignificantDigits: 7, useGrouping: false });
  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-rough-param">Parameter</label>
            <select
              id="workshop-rough-param"
              value={param}
              onChange={(e) => update("surface", e.target.value)}
            >
              {param !== "Ra" && param !== "Rz" && (
                <option disabled value={param}>
                  {t("Kies", "Select")}
                </option>
              )}
              <option>Ra</option>
              <option>Rz</option>
            </select>
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-rough-limit">{t("Bovengrens (µm)", "Upper limit (µm)")}</label>
            <NumInput
              id="workshop-rough-limit"
              value={limit}
              onChange={(v) => update("limit", v)}
              aria-invalid={Boolean(limit.trim()) && !(high > 0)}
            />
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-rough-measured">{t("Gemeten (µm)", "Measured (µm)")}</label>
            <NumInput
              id="workshop-rough-measured"
              value={measured}
              onChange={(v) => update("measured", v)}
              aria-invalid={reading !== null && !Number.isFinite(reading)}
            />
          </div>
        </div>
        <div role="status" className="workshop-check-result">
          {result ? (
            <>
              {reading !== null && (
                <strong className={result.above ? "workshop-above-limit" : undefined}>
                  {result.above
                    ? t("Boven de grens", "Above limit")
                    : t("Op of onder de grens", "At or below limit")}
                </strong>
              )}
              <p>
                {param} ≤{" "}
                {high.toLocaleString(locale, { maximumFractionDigits: 6, useGrouping: false })} µm ≈{" "}
                {format(result.convertedLimit)} µin
              </p>
            </>
          ) : (
            <p>
              {!limit.trim()
                ? t(
                    "Vul de bovengrens van de tekening in.",
                    "Enter the upper limit on the drawing.",
                  )
                : t(
                    "Controleer de parameter en meetwaarden. Gebruik een positieve grens en maximaal zes decimalen.",
                    "Check the parameter and readings. Enter a positive limit and up to six decimal places.",
                  )}
            </p>
          )}
        </div>
        <p>
          {t(
            "Vergelijk dezelfde parameter en meetinstellingen. Ra en Rz zijn niet onderling om te rekenen.",
            "Match the parameter and measurement settings. Ra and Rz cannot be directly converted.",
          )}
        </p>
        {result && (
          <Link to={"/calculators/roughness?" + fields}>
            {t("Ruwheidsprofiel en omrekening", "Surface profile and conversion")}{" "}
            <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </div>
  );
}
