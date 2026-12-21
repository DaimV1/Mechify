import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  compareReading,
  diameterDifference,
  drawingLimits,
  measurementModes,
  parseDimension,
} from "@/lib/calculators/measurement";
import { HOLE_FIELDS } from "@/lib/calculators/iso286";
import { Field, NumInput, SelectInput, CopyLink } from "./calc-ui";
import { ToleranceBand } from "./tolerance-band";
import "./shop.css";

export function Measurement() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => new URLSearchParams(search));
  const raw = (key: string, fallback = "") => values.get(key) ?? fallback;
  function edit(key: string, v: string) {
    const next = new URLSearchParams(values);
    if (key === "mode") for (const field of ["value", "u", "shaft", "shaftU"]) next.delete(field);
    if (key === "d") next.delete("assumed");
    next.set(key, v);
    setValues(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const mode = measurementModes.find((m) => m === raw("mode", "H7"));
  const manual = mode === "manual";
  const pair = mode?.includes("/");
  const assumed = raw("assumed") === "1";
  const bore = t("Boring", "Bore"),
    shaft = t("As", "Shaft"),
    size = t("Maat", "Size");
  const label = (m: string) =>
    m === "manual"
      ? t("Eigen afwijkingen", "Custom deviations")
      : m.includes("/")
        ? m
        : (HOLE_FIELDS.includes(m) ? bore : shaft) + " " + m;
  const d = parseDimension(raw("d", "25"));
  const dBad = !(d > 0) || (!manual && d > 3150);
  const limits =
    mode && !dBad
      ? drawingLimits(mode, d, parseDimension(raw("lower")), parseDimension(raw("upper")))
      : null;
  const readings = (mode ?? "").split("/").map((code, i) => {
    const key = i ? "shaft" : "value",
      uKey = i ? "shaftU" : "u";
    const value = raw(key) === "" ? null : parseDimension(raw(key));
    const u = raw(uKey) === "" ? 0 : parseDimension(raw(uKey), true);
    return {
      name: manual ? size : label(code),
      key,
      uKey,
      value,
      u,
      bad: value !== null && !(manual ? value >= 0 : value > 0),
      badU: !Number.isFinite(u),
    };
  });
  const invalid = readings.some((r) => r.bad || r.badU);
  const [first, second] = readings;
  const gap =
    limits && !invalid && pair && first.value !== null && second.value !== null
      ? diameterDifference(first.value, second.value, first.u, second.u)
      : null;
  const mm = (n: number) =>
    n.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 6,
      useGrouping: false,
    }) + " mm";
  function field(key: string, name: string, bad: boolean, defaultValue = "") {
    return (
      <Field key={key} label={name}>
        <NumInput
          id={"measurement-" + key}
          value={raw(key, defaultValue)}
          aria-invalid={bad}
          onChange={(v) => edit(key, v)}
        />
      </Field>
    );
  }
  const messages = {
    inside: t("Binnen maatgrenzen", "Within limits"),
    outside: t("Buiten maatgrenzen", "Outside limits"),
    inconclusive: t("Onbeslist", "Inconclusive"),
  };
  return (
    <div className="shop-grid">
      <section className="shop-panel">
        <h2>{t("Maten op tekening", "Drawing dimensions")}</h2>
        <div className="shop-fields">
          <Field label={t("Tolerantie", "Tolerance")}>
            <SelectInput
              id="measurement-mode"
              value={mode ?? ""}
              aria-invalid={!mode}
              onChange={(v) => edit("mode", v)}
            >
              {!mode && (
                <option disabled value="">
                  {t("Kies een tolerantie", "Choose a tolerance")}
                </option>
              )}
              {measurementModes.map((m) => (
                <option key={m} value={m}>
                  {label(m)}
                </option>
              ))}
            </SelectInput>
          </Field>
          {field(
            "d",
            t("Nominale maat (mm)", "Nominal size (mm)"),
            dBad || (!manual && !!mode && !limits),
            "25",
          )}
          {manual && (
            <>
              {field("lower", t("Onderafwijking (mm)", "Lower deviation (mm)"), !dBad && !limits)}
              {field("upper", t("Bovenafwijking (mm)", "Upper deviation (mm)"), !dBad && !limits)}
            </>
          )}
        </div>
        {assumed && (
          <p className="shop-error" data-report-result>
            {t(
              "Nominale maat geschat uit de meting. Controleer de maat op de tekening.",
              "Nominal size estimated from the reading. Check against the drawing.",
            )}
          </p>
        )}
        <p className={limits ? "shop-note" : "shop-error"}>
          {manual
            ? t(
                "Positieve nominale maat. Tel de afwijkingen met teken bij de maat op. Ondergrens ≥ 0 en kleiner dan de bovengrens.",
                "Use a positive nominal size. Add signed deviations to it. Lower limit must be ≥ 0 and below the upper limit.",
              )
            : limits
              ? t(
                  "ISO 286 · onder- en bovengrens in mm.",
                  "ISO 286 · lower and upper limits in mm.",
                )
              : t(
                  "Geen gecontroleerde tabelwaarde voor deze combinatie. Controleer maat en klasse of voer de afwijkingen van de tekening in.",
                  "No verified table entry for this selection. Check size and class or enter deviations from the drawing.",
                )}
        </p>
        <h2 className="mt-6">{t("Meetwaarden", "Readings")}</h2>
        <div className="shop-fields">
          {readings.flatMap((r) => [
            field(r.key, r.name + " · " + t("gemeten (mm)", "measured (mm)"), r.bad),
            field(r.uKey, r.name + " · U (µm)", r.badU),
          ])}
        </div>
        {invalid && (
          <p role="alert" className="shop-error">
            {manual
              ? t(
                  "Gebruik een meetwaarde en U van nul of hoger.",
                  "Use a nonnegative reading and U.",
                )
              : t("Geef positieve meetwaarden en U ≥ 0 op.", "Use positive readings and U ≥ 0.")}
          </p>
        )}
        <p className="shop-note">
          {t(
            "U is de uitgebreide meetonzekerheid (±). Laat leeg voor een vergelijking zonder onzekerheid. Bij een andere tolerantie worden de metingen gewist.",
            "U is the expanded measurement uncertainty (±). Leave blank to compare without uncertainty. Changing tolerance clears the readings.",
          )}
        </p>
        <p className="shop-note">
          {t(
            "Maximaal 6 decimalen in mm en 3 in µm. Invoer tot 1 000 000 per veld.",
            "Up to 6 decimals in mm and 3 in µm. Input magnitude up to 1 000 000 per field.",
          )}
        </p>
        <CopyLink />
      </section>
      <section className="shop-panel">
        <h2>{t("Maatcontrole", "Size check")}</h2>
        <div role="status">
          {!limits || invalid ? (
            <p className="shop-error">
              {t("Controleer de gemarkeerde velden.", "Check the highlighted fields.")}
            </p>
          ) : (
            limits.map(({ min, max }, i) => {
              const { value, u, name } = readings[i];
              const status = value === null ? null : compareReading(min, max, value, u);
              return (
                <div key={name}>
                  <ToleranceBand
                    label={name}
                    min={min}
                    max={max}
                    value={value}
                    u={u}
                    locale={locale}
                  />
                  {status ? (
                    <p
                      data-report-result
                      className={status === "inside" ? "text-accent" : "shop-error"}
                    >
                      {assumed && t("Indicatie · ", "Estimate · ")}
                      {name} · {messages[status]}
                    </p>
                  ) : (
                    <p className="shop-note">{t("Vul de meetwaarde in.", "Enter the reading.")}</p>
                  )}
                </div>
              );
            })
          )}
          {gap && (
            <>
              <dl className="shop-results mt-6">
                <div>
                  <dt>{t("Gemeten diameterverschil", "Measured diameter difference")}</dt>
                  <dd>{mm(gap.value)}</dd>
                </div>
                <div>
                  <dt>{t("Boring − as", "Bore − shaft")}</dt>
                  <dd>
                    {gap.min !== gap.max && gap.min <= 0 && gap.max >= 0
                      ? t("Onbeslist met U", "Inconclusive with U")
                      : gap.value > 0
                        ? t("Speling", "Clearance")
                        : gap.value < 0
                          ? t("Overmaat", "Interference")
                          : t("Gelijk", "Equal")}
                  </dd>
                </div>
                {gap.min !== gap.max && (
                  <div>
                    <dt>{t("Bereik met opgegeven U", "Range with entered U")}</dt>
                    <dd>
                      {mm(gap.min)} … {mm(gap.max)}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="shop-note">
                {t(
                  "Het bereik gebruikt ± de som van beide U-waarden. Leeg telt als nul. Positief is speling, negatief is overmaat.",
                  "The range uses ± the sum of both U values. Blank counts as zero. Positive means clearance, negative means interference.",
                )}
              </p>
            </>
          )}
        </div>
        <p className="shop-note">
          {t(
            "De grenzen tellen mee. Ligt het meetinterval deels buiten en deels binnen de grenzen, dan is de uitkomst onbeslist. Dit is een maatvergelijking, geen formele conformiteitsverklaring.",
            "Limits are inclusive. An interval partly inside and partly outside the limits is inconclusive. This is a dimensional comparison only, not a formal statement of conformity.",
          )}
        </p>
      </section>
    </div>
  );
}
