import { numberFor } from "@/lib/i18n/number";
import { ReverseCheck } from "@/components/toolkit/reverse-check";
import { OringGroove, SchemaPanel } from "@/components/toolkit/schema";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  computeOringGroove,
  fmtOring,
  SEAL_TYPES,
  STANDARD_CORDS,
  type SealType,
} from "@/lib/calculators/oring";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  NumInput,
  ValidatedNumField,
  parseNum,
  ResultGrid,
  SelectInput,
  SourceBadge,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

/**
 * M-02 (audit, 17 sept 2026): the tool registry badged this whole tool
 * "ISO 3601-1", which only actually governs the standard cord diameters.
 * The groove itself is a squeeze%/width-factor design rule, not an ISO
 * 3601-2 gland-table lookup — ISO 3601-2:2025 is the current standard for
 * housing/groove dimensions. Labelling the groove as an estimate keeps a
 * preliminary number from being read as a normative table result.
 */
const ORING_META: EngineeringSourceMeta = {
  basisType: "heuristic",
  reference: "ISO 3601-1 cord sizes · preliminary gland estimate (squeeze% / width factor)",
  status: "estimate",
  checkedDate: "2026-09-17",
  validityRange: {
    nl: "Standaard metrische koorden 1,80-7,00 mm",
    en: "Standard metric cords 1.80-7.00 mm",
  },
  assumptions: {
    nl: "Groefdiepte/-breedte zijn een ontwerpregel-schatting, geen ISO 3601-2 gland-tabel. Controleert geen toepassingstype (as/zuiger/vlak), zwelmarge, extrusiespleet of oppervlakteruwheid.",
    en: "Groove depth/width are a design-rule estimate, not an ISO 3601-2 gland lookup. Does not check application type (rod/piston/face), swell allowance, extrusion gap or surface finish.",
  },
  verification: {
    nl: "Controleer de definitieve gland tegen ISO 3601-2:2025 of de fabrikant-designgids vóór productie.",
    en: "Verify the final gland against ISO 3601-2:2025 or the manufacturer's design guide before production.",
  },
  sourceUrl: "https://www.iso.org/standard/85921.html",
};

const T = {
  nl: {
    heading: "Voorontwerp O-ringgroef bij koorddiameter",
    intro:
      "Groefdiepte = koord × (1 − squeeze%). Groefbreedte = koord × breedtefactor (ruimte voor volumeverplaatsing en thermische uitzetting).",
    cordDiameter: "Koorddiameter (mm)",
    direction: "Richting",
    radial: "Radiaal (as/boring)",
    axial: "Axiaal (flens/vlak)",
    application: "Toepassing",
    squeeze: (min: number, max: number) => `Squeeze % (richtwaarde ${min}–${max}%)`,
    widthFactor: "Breedtefactor (× koord)",
    fillValid: "Vul een geldige koorddiameter en squeeze% (0–100) in.",
    outOfRange: (squeeze: string, min: number, max: number, seal: string) =>
      `Squeeze ${squeeze}% ligt buiten de richtwaarde ${min}–${max}% voor ${seal}. Te weinig squeeze lekt, te veel verkort de levensduur van de O-ring.`,
    overfilled: (fill: string) =>
      `Ongeldige geometrie: de O-ring vult ${fill}% van de groefdoorsnede — dat is meer dan 100% vóór zwelling, toleranties of montagerek. De ring past niet in deze groef. Verhoog de breedtefactor of verlaag de squeeze%.`,
    fillPercent: "Vulgraad (doorsnede)",
    depthRadial: "Groefdiepte (radiaal)",
    depthAxial: "Groefdiepte (axiaal)",
    grooveWidth: "Groefbreedte",
    estimate: "Voorlopige schatting — productietoleranties niet bepaald.",
    standardCords: "Standaard ISO-koorden",
    thCord: "Koord Ø (mm)",
    thDepthAt: (pct: number) => `Groefdiepte @ ${pct}% squeeze`,
    sourceBadge:
      "ISO 3601-1 definieert 1,80 / 2,65 / 3,55 / 5,30 / 7,00 mm als standaard metrische koorddiameters. Groefafmetingen hier zijn een ontwerpregel (squeeze% en breedtefactor), geen ISO 3601-2 gland-tabel.",
    copy: (
      cord: string,
      seal: string,
      squeeze: string,
      depthLabel: string,
      depth: string,
      width: string,
      fill: string,
    ) =>
      [
        `${depthLabel} = ${depth} mm`,
        `Groefbreedte = ${width} mm`,
        `Vulgraad = ${fill}%`,
        `Koord Ø${cord} mm, ${seal}, squeeze ${squeeze}%`,
      ].join("\n"),
  },
  en: {
    heading: "Preliminary O-ring groove design at cord diameter",
    intro:
      "Groove depth = cord × (1 − squeeze%). Groove width = cord × width factor (room for volume displacement and thermal expansion).",
    cordDiameter: "Cord diameter (mm)",
    direction: "Direction",
    radial: "Radial (shaft/bore)",
    axial: "Axial (flange/face)",
    application: "Application",
    squeeze: (min: number, max: number) => `Squeeze % (guideline ${min}–${max}%)`,
    widthFactor: "Width factor (× cord)",
    fillValid: "Enter a valid cord diameter and squeeze% (0–100).",
    outOfRange: (squeeze: string, min: number, max: number, seal: string) =>
      `Squeeze ${squeeze}% is outside the guideline ${min}–${max}% for ${seal.toLowerCase()}. Too little squeeze leaks, too much shortens the O-ring's life.`,
    overfilled: (fill: string) =>
      `Invalid geometry: the O-ring fills ${fill}% of the groove cross-section — over 100% before any swelling, tolerances or installation stretch. The ring does not fit in this groove. Increase the width factor or reduce squeeze%.`,
    fillPercent: "Fill (cross-section)",
    depthRadial: "Groove depth (radial)",
    depthAxial: "Groove depth (axial)",
    grooveWidth: "Groove width",
    estimate: "Preliminary estimate — manufacturing tolerances not determined.",
    standardCords: "Standard ISO cords",
    thCord: "Cord Ø (mm)",
    thDepthAt: (pct: number) => `Groove depth @ ${pct}% squeeze`,
    sourceBadge:
      "ISO 3601-1 defines 1.80 / 2.65 / 3.55 / 5.30 / 7.00 mm as standard metric cord diameters. Groove dimensions here are a design rule (squeeze% and width factor), not an ISO 3601-2 gland table.",
    copy: (
      cord: string,
      seal: string,
      squeeze: string,
      depthLabel: string,
      depth: string,
      width: string,
      fill: string,
    ) =>
      [
        `${depthLabel} = ${depth} mm`,
        `Groove width = ${width} mm`,
        `Fill = ${fill}%`,
        `Cord Ø${cord} mm, ${seal}, squeeze ${squeeze}%`,
      ].join("\n"),
  },
};

export function OringGroovesCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [cord, setCord] = useState(search.get("cord") ?? "3.55");
  const [direction, setDirection] = useState(search.get("dir") ?? "radiaal");
  const directionValid = direction === "radiaal" || direction === "axiaal";
  const directionError = directionValid
    ? undefined
    : locale === "nl"
      ? "Kies een ondersteunde richting."
      : "Choose a supported direction.";
  const [sealType, setSealType] = useState<SealType>(
    (search.get("seal") as SealType) ?? "statisch",
  );
  const seal = SEAL_TYPES.find((s) => s.id === sealType);
  const sealError = seal
    ? undefined
    : locale === "nl"
      ? "Kies een ondersteunde toepassing."
      : "Choose a supported application.";
  const sealLabel = (s: { label: string; labelEn: string }) =>
    locale === "nl" ? s.label : s.labelEn;
  const [squeeze, setSqueeze] = useState(search.get("sq") ?? (seal ? String(seal.default) : ""));
  const [widthFactor, setWidthFactor] = useState(search.get("wf") ?? "1.4");

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("cord", cord);
    next.set("dir", direction);
    next.set("seal", sealType);
    next.set("sq", squeeze);
    next.set("wf", widthFactor);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cord, direction, sealType, squeeze, widthFactor]);

  function onSealType(id: SealType) {
    setSealType(id);
    const s = SEAL_TYPES.find((x) => x.id === id);
    if (s) setSqueeze(String(s.default));
  }

  const cordVal = parseNum(cord);
  const cordValid = cordVal != null && STANDARD_CORDS.includes(cordVal);
  const cordError = cordValid
    ? undefined
    : locale === "nl"
      ? "Kies een ondersteunde koorddiameter."
      : "Choose a supported cord diameter.";
  const squeezeVal = parseNum(squeeze);
  const widthFactorVal = parseNum(widthFactor) ?? NaN;
  const resultCandidate =
    cordValid && cordVal != null && squeezeVal != null
      ? computeOringGroove(cordVal, squeezeVal, widthFactorVal)
      : null;
  const widthError =
    !Number.isFinite(widthFactorVal) || widthFactorVal <= 1
      ? locale === "nl"
        ? "Vul een breedtefactor groter dan 1 in."
        : "Enter a width factor greater than 1."
      : seal &&
          STANDARD_CORDS.some((c) => computeOringGroove(c, seal.default, widthFactorVal) == null)
        ? locale === "nl"
          ? "Vul een kleinere breedtefactor in."
          : "Enter a smaller width factor."
        : undefined;
  const result = widthError || !seal || !directionValid ? null : resultCandidate;
  const outOfRange =
    seal != null &&
    squeezeVal != null &&
    (squeezeVal < seal.squeezeMin || squeezeVal > seal.squeezeMax);

  const copy = useMemo(() => {
    if (!result || result.overfilled || !seal) return "";
    const depthLabel = direction === "radiaal" ? t.depthRadial : t.depthAxial;
    return [
      t.copy(
        cord,
        sealLabel(seal),
        squeeze,
        depthLabel,
        numberFor(locale, fmtOring, result.depth),
        numberFor(locale, fmtOring, result.width),
        numberFor(locale, fmtOring, result.fillPercent, 2),
      ),
      t.estimate,
      ...(outOfRange
        ? [t.outOfRange(squeeze, seal.squeezeMin, seal.squeezeMax, sealLabel(seal))]
        : []),
      metaCopyLine(ORING_META, locale),
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, cord, sealType, squeeze, direction, locale, outOfRange]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <Note>{t.intro}</Note>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm text-muted">
            <label htmlFor="oring-cord">{t.cordDiameter}</label>
            <SelectInput
              id="oring-cord"
              value={cordValid ? String(cordVal) : ""}
              onChange={setCord}
              aria-invalid={Boolean(cordError)}
              aria-describedby={cordError ? "oring-cord-error" : undefined}
            >
              {!cordValid && (
                <option value="" disabled>
                  {locale === "nl" ? "Kies koorddiameter" : "Choose cord diameter"}
                </option>
              )}
              {STANDARD_CORDS.map((c) => (
                <option key={c} value={c}>
                  {c.toFixed(2)}
                </option>
              ))}
            </SelectInput>
            {cordError && (
              <p id="oring-cord-error" role="alert" className="text-sm text-danger">
                {cordError}
              </p>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm text-muted">
            <label htmlFor="oring-direction">{t.direction}</label>
            <SelectInput
              id="oring-direction"
              value={directionValid ? direction : ""}
              onChange={setDirection}
              aria-invalid={Boolean(directionError)}
              aria-describedby={directionError ? "oring-direction-error" : undefined}
            >
              {!directionValid && (
                <option value="" disabled>
                  {locale === "nl" ? "Kies richting" : "Choose direction"}
                </option>
              )}
              <option value="radiaal">{t.radial}</option>
              <option value="axiaal">{t.axial}</option>
            </SelectInput>
            {directionError && (
              <p id="oring-direction-error" role="alert" className="text-sm text-danger">
                {directionError}
              </p>
            )}
          </div>
          <Field label={t.application}>
            <SelectInput
              value={seal ? sealType : ""}
              onChange={(v) => onSealType(v as SealType)}
              aria-invalid={Boolean(sealError)}
              aria-describedby={sealError ? "oring-seal-error" : undefined}
            >
              {!seal && (
                <option value="" disabled>
                  {locale === "nl" ? "Kies toepassing" : "Choose application"}
                </option>
              )}
              {SEAL_TYPES.map((s) => (
                <option key={s.id} value={s.id}>
                  {sealLabel(s)}
                </option>
              ))}
            </SelectInput>
            {sealError && (
              <p id="oring-seal-error" role="alert" className="text-sm text-danger">
                {sealError}
              </p>
            )}
          </Field>
          <Field label={seal ? t.squeeze(seal.squeezeMin, seal.squeezeMax) : "Squeeze %"}>
            <NumInput id="oring-squeeze" value={squeeze} onChange={setSqueeze} />
          </Field>
          <ValidatedNumField
            label={t.widthFactor}
            id="oring-width"
            value={widthFactor}
            onChange={setWidthFactor}
            error={widthError}
            validateInitially={search.has("wf")}
          />
        </div>

        {cordError || widthError || !seal || !directionValid ? null : !result ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.fillValid}
          </p>
        ) : (
          <>
            {result.overfilled ? (
              <p className="mt-3 text-sm font-medium leading-relaxed text-danger" role="alert">
                {t.overfilled(numberFor(locale, fmtOring, result.fillPercent, 2))}
              </p>
            ) : outOfRange ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {t.outOfRange(squeeze, seal.squeezeMin, seal.squeezeMax, sealLabel(seal))}
              </p>
            ) : null}
            <p className="mt-4 text-sm font-medium text-muted">{t.estimate}</p>
            <ResultGrid
              items={[
                {
                  label: direction === "radiaal" ? t.depthRadial : t.depthAxial,
                  value: `${numberFor(locale, fmtOring, result.depth)} mm`,
                },
                { label: t.grooveWidth, value: `${numberFor(locale, fmtOring, result.width)} mm` },
                {
                  label: t.fillPercent,
                  value: `${numberFor(locale, fmtOring, result.fillPercent, 2)} %`,
                },
              ]}
            />
            {!result.overfilled ? (
              <div className="flex flex-wrap gap-2">
                <CopyResult text={copy} />
                <CopyLink />
              </div>
            ) : null}
          </>
        )}
        <SourceMetaBadge meta={ORING_META} />
        <ReverseCheck
          title={
            locale === "nl"
              ? "Bestaande groef toetsen met gekozen koord"
              : "Check existing groove with selected cord"
          }
          labels={[
            locale === "nl" ? "Diepte (mm)" : "Depth (mm)",
            locale === "nl" ? "Breedte (mm)" : "Width (mm)",
          ]}
          evaluate={([depth, width]) => {
            if (!cordVal || !cordValid || depth <= 0 || width <= 0) return [];
            const squeezePct = 100 * (1 - depth / cordVal);
            const fill = (25 * Math.PI * cordVal ** 2) / (depth * width);
            const fmt = (n: number) =>
              n.toLocaleString(locale, { maximumFractionDigits: 3 }) + " %";
            return [
              (locale === "nl" ? "Compressie " : "Squeeze ") + fmt(squeezePct),
              (locale === "nl" ? "Vulgraad " : "Fill ") + fmt(fill),
              ...(fill > 100 ? [locale === "nl" ? "Overvuld (>100%)" : "Overfilled (>100%)"] : []),
              ...(squeezePct <= 0 ? [locale === "nl" ? "Geen compressie" : "No compression"] : []),
            ];
          }}
        />
      </CalcPanel>
      {directionValid && (
        <SchemaPanel
          caption={
            locale === "en"
              ? `Empty groove section · dimensions in mm · not to scale. ${t.estimate}`
              : `Lege groefdoorsnede · maten in mm · niet op schaal. ${t.estimate}`
          }
        >
          <OringGroove
            kind={direction === "axiaal" ? "axial" : "radial"}
            t={result?.depth}
            b={result?.width}
          />
        </SchemaPanel>
      )}

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.standardCords}
        </h2>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thCord}</th>
                <th>
                  {seal
                    ? t.thDepthAt(seal.default)
                    : locale === "nl"
                      ? "Groefdiepte"
                      : "Groove depth"}
                </th>
                <th>{t.grooveWidth}</th>
                <th>{t.fillPercent}</th>
              </tr>
            </thead>
            <tbody>
              {STANDARD_CORDS.map((c) => {
                const r = seal ? computeOringGroove(c, seal.default, widthFactorVal) : null;
                return (
                  <tr key={c} className={cordVal === c ? "is-active" : ""}>
                    <th scope="row" className="normal-case">
                      {c.toFixed(2)}
                    </th>
                    <td>{r ? `${numberFor(locale, fmtOring, r.depth)} mm` : "—"}</td>
                    <td>{r ? `${numberFor(locale, fmtOring, r.width)} mm` : "—"}</td>
                    <td className={r?.overfilled ? "text-danger" : undefined}>
                      {r
                        ? `${numberFor(locale, fmtOring, r.fillPercent, 2)} %${r.overfilled ? " ⚠" : ""}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SourceBadge>{t.sourceBadge}</SourceBadge>
      </section>
    </>
  );
}
