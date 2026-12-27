import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { roughness, roughnessInput } from "@/lib/calculators/roughness";
import { Field, NumInput, SelectInput, SourceLink } from "./calc-ui";
import "./shop.css";

function SurfaceProfile({ rz, label }: { rz: boolean; label: string }) {
  const accent = "var(--color-accent)";
  const line =
    "M18 82L28 63L42 106L61 48L74 96L85 72L101 113L118 66L128 91L149 33L164 85L183 61L199 111L216 74L233 122L251 58L267 89L286 69L302 82";
  return (
    <svg className="tool-blueprint w-full" viewBox="0 0 360 152" role="img" aria-label={label}>
      {!rz && <path d={line + "Z"} fill={accent} fillOpacity=".22" />}
      <path d="M12 82H314" fill="none" stroke="currentColor" strokeDasharray="9 3 2 3" />
      <path d={line} fill="none" stroke={accent} strokeWidth="2" />
      {rz ? (
        <path
          d="M149 33H337M233 122H337M327 28V127M322 38l10 -10M322 127l10 -10"
          stroke="currentColor"
          fill="none"
        />
      ) : (
        <path
          d="M61 48V82M101 113V82M149 33V82M199 111V82M233 122V82M251 58V82"
          stroke="currentColor"
          fill="none"
        />
      )}
    </svg>
  );
}

export function Roughness() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useState(() => new URLSearchParams(search));
  const param = params.get("param") ?? "Ra",
    unit = params.get("unit") ?? "um";
  const measuredUnit = params.get("measuredUnit") ?? unit;
  const validMeasuredUnit = measuredUnit === "um" || measuredUnit === "uin";
  const validParam = param === "Ra" || param === "Rz",
    validUnit = unit === "um" || unit === "uin";
  const limit = params.get("limit") ?? (param === "Ra" && unit === "um" ? "1.6" : "");
  const measured = params.get("measured") ?? "";
  function update(k: string, v: string) {
    const next = new URLSearchParams(params);
    if (k === "param" || k === "unit") {
      next.set("limit", "");
    }
    if (k === "unit" && validMeasuredUnit) next.set("measuredUnit", measuredUnit);
    if (k === "param" || k === "measuredUnit") {
      next.delete("measured");
    }
    next.set(k, v);
    setParams(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const symbol = unit === "um" ? "µm" : "µin";
  const measuredSymbol = measuredUnit === "um" ? "µm" : "µin";
  const n = (v: number) =>
    v.toLocaleString(locale, { maximumSignificantDigits: 13, useGrouping: false });
  const converted = (v: number, from: string) => n(v) + (from === "um" ? " µin" : " µm");
  const high = roughnessInput(limit),
    reading = measured.trim() === "" ? null : roughnessInput(measured);
  const result = roughness(param, unit, high, reading, measuredUnit);
  const rz = param === "Rz";
  const profile = rz
    ? t("Piek tot dal in één sectie", "Peak to valley in one section")
    : t("Afwijkingen ten opzichte van de gemiddelde lijn", "Deviations from the mean line");
  return (
    <div className="shop-grid">
      <section className="shop-panel">
        <h2>{t("Ruwheid op de tekening", "Drawing specification")}</h2>
        <div className="shop-fields">
          <Field label="Parameter">
            <SelectInput
              id="roughness-param"
              value={validParam ? param : ""}
              aria-invalid={!validParam}
              onChange={(v) => update("param", v)}
            >
              {!validParam && (
                <option value="" disabled>
                  —
                </option>
              )}
              <option>Ra</option>
              <option>Rz</option>
            </SelectInput>
          </Field>
        </div>
        <div className="shop-fields">
          <Field label={t("Eenheid tekening", "Drawing unit")}>
            <SelectInput
              id="roughness-unit"
              value={validUnit ? unit : ""}
              aria-invalid={!validUnit}
              onChange={(v) => update("unit", v)}
            >
              {!validUnit && (
                <option value="" disabled>
                  —
                </option>
              )}
              <option value="um">µm</option>
              <option value="uin">µin</option>
            </SelectInput>
          </Field>
          <Field label={t("Bovengrens", "Upper limit") + (validUnit ? " (" + symbol + ")" : "")}>
            <NumInput
              id="roughness-limit"
              value={limit}
              aria-invalid={!(high > 0)}
              onChange={(v) => update("limit", v)}
            />
          </Field>
        </div>
        <div className="shop-fields">
          <Field label={t("Eenheid meter", "Meter unit")}>
            <SelectInput
              id="roughness-measured-unit"
              value={validMeasuredUnit ? measuredUnit : ""}
              aria-invalid={!validMeasuredUnit}
              onChange={(v) => update("measuredUnit", v)}
            >
              {!validMeasuredUnit && (
                <option value="" disabled>
                  —
                </option>
              )}
              <option value="um">µm</option>
              <option value="uin">µin</option>
            </SelectInput>
          </Field>
          <Field
            label={
              t("Meetwaarde", "Reading") +
              (validParam ? " " + param : "") +
              (validMeasuredUnit ? " (" + measuredSymbol + ")" : "") +
              t(" · optioneel", " · optional")
            }
          >
            <NumInput
              id="roughness-measured"
              value={measured}
              aria-invalid={reading !== null && !(reading >= 0)}
              onChange={(v) => update("measured", v)}
            />
          </Field>
        </div>
        <p className="shop-note">
          {t(
            "Een andere eenheid wist de bijbehorende waarde. Wisselen tussen Ra en Rz wist beide waarden.",
            "Changing a unit clears its value. Switching between Ra and Rz clears both values.",
          )}
        </p>
        {validParam && (
          <>
            <SurfaceProfile rz={rz} label={profile} />
            <p className="shop-note">
              {profile}
              {t(" · schematisch", " · schematic")}
            </p>
          </>
        )}
      </section>
      <section className="shop-panel">
        <h2>{t("Grenswaarde en omrekening", "Limit and conversion")}</h2>
        {!result ? (
          <p role="alert" className="shop-error">
            {t(
              "Kies parameter en eenheid. Gebruik een positieve bovengrens en een niet-negatieve meetwaarde met maximaal 7 cijfers vóór en 6 na de komma.",
              "Choose a parameter and unit. Enter a positive limit and a non-negative reading with up to 7 integer and 6 decimal digits.",
            )}
          </p>
        ) : (
          <dl className="shop-results" aria-live="polite">
            <div>
              <dt>
                {param} · {t("bovengrens", "upper limit")}
              </dt>
              <dd>
                {n(high)} {symbol} ≈ {converted(result.convertedLimit, unit)}
              </dd>
            </div>
            {reading !== null && result.convertedMeasurement !== null && (
              <>
                <div>
                  <dt>
                    {param} · {t("gemeten", "measured")}
                  </dt>
                  <dd>
                    {n(reading)} {measuredSymbol} ≈{" "}
                    {converted(result.convertedMeasurement, measuredUnit)}
                  </dd>
                </div>
                <div>
                  <dt>{t("Vergelijking", "Comparison")}</dt>
                  <dd>
                    {result.above
                      ? t("Boven de grens", "Above limit")
                      : t("Op of onder de grens", "At or below limit")}
                  </dd>
                </div>
              </>
            )}
          </dl>
        )}
        {validParam && (
          <p className="shop-note">
            {rz
              ? t(
                  "Rz beschrijft de gemiddelde piek-dalhoogte van de profielsecties volgens ISO 21920. Controleer bij oudere tekeningen welke definitie geldt.",
                  "Under ISO 21920, Rz describes the mean peak-to-valley height across profile sections. Check which definition applies to older drawings.",
                )
              : t(
                  "Ra is het rekenkundig gemiddelde van de absolute hoogteafwijkingen van het ruwheidsprofiel ten opzichte van de gemiddelde lijn.",
                  "Ra is the arithmetic mean of the absolute deviations of the roughness profile from its mean line.",
                )}
          </p>
        )}
        <p className="shop-note">
          {t(
            "Er is geen vaste omrekenfactor tussen Ra en Rz. De bewerking alleen garandeert geen ruwheid. 1 µin = 0,0254 µm.",
            "Ra and Rz have no fixed conversion factor. A process alone cannot guarantee a finish. 1 µin = 0.0254 µm.",
          )}
        </p>
        <p className="shop-note">
          {t(
            "Alleen een numerieke vergelijking met een expliciete bovengrens. Controleer filter, beoordelingslengte, meetrichting, meetonzekerheid en acceptatieregel vóór vrijgave.",
            "This only compares numbers against an explicit upper limit. Verify filtering, evaluation length, measurement direction, uncertainty and acceptance rule before release.",
          )}
        </p>
        <SourceLink href="https://guide.digitalsurf.com/en/guide-iso-21920-parameters.html">
          Digital Surf · ISO 21920
        </SourceLink>
        <SourceLink href="https://www.nist.gov/pml/owm/si-units-length">NIST · SI</SourceLink>
      </section>
    </div>
  );
}
