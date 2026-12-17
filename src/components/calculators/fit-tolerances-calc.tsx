import { numberFor } from "@/lib/i18n/number";
import { parseQty } from "@/lib/toolkit/units";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  absoluteLimits,
  BANDS,
  DISPUTED_P6_FIRST_BAND,
  FITS,
  HOLE_FIELDS,
  SHAFT_FIELDS,
  bandIndex,
  clearanceRange as clearanceRangeNl,
  computeFit,
  fitExtendable,
  holeDeviationAt,
  holeExtendable,
  isExtendedBand,
  shaftDeviationAt,
  shaftExtendable,
} from "@/lib/calculators/iso286";
import { useLocale } from "@/lib/i18n/locale-context";
import { readStoredDiameter, storeDiameter } from "@/lib/tools";
import { mmFromUm } from "@/lib/utils";
import {
  CadCallout,
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  KindDot,
  Note,
  ResultGrid,
  SelectInput,
  SourceLink,
  ValidatedNumField,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

const FIT_META: EngineeringSourceMeta = {
  basisType: "standard",
  reference: "ISO 286-2:2010",
  status: "current",
  checkedDate: "2026-09-17",
  validityRange: {
    nl: "Nominale Ø >0-3150 mm; c11/k6/n6/p6/s6 beperkt tot ≤50 mm (geen gesloten formule)",
    en: "Nominal Ø >0-3150 mm; c11/k6/n6/p6/s6 limited to ≤50 mm (no closed formula)",
  },
  assumptions: {
    nl: "Alleen maatpassing — omhullende/vorm en geometrische toleranties zijn aparte controles (zie ISO 22081 / ISO 1101).",
    en: "Size fit only — envelope/form and geometric tolerances are separate checks (see ISO 22081 / ISO 1101).",
  },
  sourceUrl: "https://committee.iso.org/standard/54915.html?browse=tc",
};

const T = {
  nl: {
    heading: "Nominale passing",
    intro: (
      <>
        Nominale Ø in mm, boven 0 t/m 3150 mm. In de kleinste band (&gt;0–≤3 mm) zijn alleen H6–H11,
        JS7, h6 en h7 als tabelwaarden opgenomen. p6 is daar afgeleid en betwist; overige klassen
        tonen "—".
      </>
    ),
    diameterLabel: "Nominale Ø (mm)",
    fitLabel: "Passing",
    upTo50: " (t/m 50 mm)",
    fillDiameter: "Vul een nominale Ø in.",
    fillPositive: "Vul een nominale Ø groter dan 0 in.",
    fillRange: "Vul een nominale Ø van maximaal 3150 mm in.",
    noFormula: (fitId: string, d: number, bandLabel: string) => (
      <>
        {fitId} heeft geen formule voor c, k, n, p of s en is alleen beschikbaar t/m 50 mm. Ø {d} mm
        valt in band {bandLabel} mm. Kies H7/h6, H7/g6, H8/f7 of H9/d9 voor de volledige reeks, of
        blijf onder 50 mm.
      </>
    ),
    noBand: (fitId: string, d: number) => (
      <>
        Geen ISO-band voor Ø {d} mm, of {fitId} heeft nog geen geverifieerde waarde in die band (zie
        de kleinste band hierboven). Tabellen: boven 0 t/m 3150 mm.
      </>
    ),
    band: "band",
    hole: "Gat",
    shaft: "As",
    clearanceMinMax: "Speling min … max",
    absoluteLimits: "Absolute grensmaten",
    chainToBearing: "Gebruik deze Ø in Lagerpassingen →",
    extendedNote:
      "Boven 50 mm: de IT-breedte komt uit de ISO 286-1-tabel (exact), de fundamentele afwijking van G/F/D en g/f/d uit de formule — boven Ø400 kan die 1 µm van de tabelwaarde verschillen.",
    disputedP6Note:
      "Betwiste waarde in deze band (>0–≤3 mm): p6 hier is afgeleid (niet uit een tabel overgenomen). Een andere geïndexeerde bron vermeldt mogelijk es=+12/ei=+6 µm i.p.v. de +16/+10 hier — als dat klopt wordt H7/p6 in deze band een overgangspassing, geen lijnpassing. Controleer tegen een primaire ISO 286-2-tabel vóór gebruik.",
    disputedP6ShortNote:
      "Betwiste waarde in deze band (>0–≤3 mm) — zie † bij de astolerantietabel hieronder voor details.",
    copyLine: (d: number, fitId: string, bandLabel: string) =>
      `Ø ${d} mm · ${fitId} · band ${bandLabel} mm`,
    sec1Title: "1. Voorkeurpassingen",
    sec1Note:
      "Minimum … maximum speling in mm. Negatief = overmaat. H7/p6 boven 3 t/m 18 mm: max. 0 µm (lijnpassing mogelijk); boven 0 t/m 3 mm betwist.",
    thDiameter: "Ø (mm)",
    onlyTo50: "* alleen t/m 50 mm (geen formule voor c, k, n, p of s).",
    whenWhichFit: "Wanneer welke passing",
    sec2Title: "2. Gattoleranties",
    sec2Note: "Bovenafwijking ES / onderafwijking EI, in mm. JS7 = ±IT7/2, niet afgerond.",
    sec2Footnote:
      'H6–H11, F8, G7 en JS7 zijn berekend uit de ISO 286-1-formules boven 50 mm. * K7 en N7 hebben geen formule en blijven t/m 50 mm. In de >0–≤3 mm-band tonen F8, G7, K7 en N7 "—": niet gegokt, nog niet tegen een primaire bron gecontroleerd.',
    sec3Title: "3. Astoleranties",
    sec3Note: "Bovenafwijking es / onderafwijking ei, in mm.",
    sec3Footnote:
      "Diameters: boven de ondergrens tot en met de bovengrens. JS7 is ±IT7/2 volgens ISO 286-2, zonder afronding naar hele µm. d9, f7, g6, h6 en h7 zijn berekend uit de ISO 286-1-formules boven 50 mm. * c11, k6, n6, p6 en s6 hebben geen formule en blijven t/m 50 mm. Naslag, geen vervanging van de norm.",
    sourceHole: "RoyMech ISO 286-2 hole tolerances",
    sourceShaft: "RoyMech ISO 286-2 shaft tolerances",
    sourceMain: "RoyMech ISO 286-2",
  },
  en: {
    heading: "Nominal fit",
    intro: (
      <>
        Nominal Ø in mm, above 0 up to 3150 mm. In the smallest band (&gt;0–≤3 mm) only H6–H11, JS7,
        h6 and h7 are included as table values. p6 is derived and disputed there; other classes show
        "—".
      </>
    ),
    diameterLabel: "Nominal Ø (mm)",
    fitLabel: "Fit",
    upTo50: " (up to 50 mm)",
    fillDiameter: "Enter a nominal Ø.",
    fillPositive: "Enter a nominal Ø greater than 0.",
    fillRange: "Enter a nominal Ø no greater than 3150 mm.",
    noFormula: (fitId: string, d: number, bandLabel: string) => (
      <>
        {fitId} has no formula for c, k, n, p or s and is only available up to 50 mm. Ø {d} mm falls
        in band {bandLabel} mm. Choose H7/h6, H7/g6, H8/f7 or H9/d9 for the full range, or stay
        under 50 mm.
      </>
    ),
    noBand: (fitId: string, d: number) => (
      <>
        No ISO band for Ø {d} mm, or {fitId} has no verified value yet in that band (see the
        smallest band above). Tables: above 0 up to 3150 mm.
      </>
    ),
    band: "band",
    hole: "Hole",
    shaft: "Shaft",
    clearanceMinMax: "Clearance min … max",
    absoluteLimits: "Absolute limits",
    chainToBearing: "Use this Ø in Bearing fits →",
    extendedNote:
      "Above 50 mm: the IT width comes from the ISO 286-1 table (exact), the fundamental deviation of G/F/D and g/f/d from the formula — above Ø400 it can differ by 1 µm from the table value.",
    disputedP6Note:
      "Disputed value in this band (>0–≤3 mm): p6 here is derived (not transcribed from a table). Another indexed source reportedly lists es=+12/ei=+6 µm instead of the +16/+10 used here — if that's correct, H7/p6 in this band becomes a transition fit, not a line fit. Verify against a primary ISO 286-2 table before use.",
    disputedP6ShortNote:
      "Disputed value in this band (>0–≤3 mm) — see † at the shaft-tolerance table below for details.",
    copyLine: (d: number, fitId: string, bandLabel: string) =>
      `Ø ${d} mm · ${fitId} · band ${bandLabel} mm`,
    sec1Title: "1. Preferred fits",
    sec1Note:
      "Minimum … maximum clearance in mm. Negative = interference. H7/p6 above 3 through 18 mm: max. 0 µm (line fit possible); above 0 through 3 mm disputed.",
    thDiameter: "Ø (mm)",
    onlyTo50: "* only up to 50 mm (no formula for c, k, n, p or s).",
    whenWhichFit: "Which fit, when",
    sec2Title: "2. Hole tolerances",
    sec2Note: "Upper deviation ES / lower deviation EI, in mm. JS7 = ±IT7/2, not rounded.",
    sec2Footnote:
      'H6–H11, F8, G7 and JS7 are computed from the ISO 286-1 formulas above 50 mm. * K7 and N7 have no formula and stay limited to 50 mm. In the >0–≤3 mm band, F8, G7, K7 and N7 show "—": not guessed, not yet checked against a primary source.',
    sec3Title: "3. Shaft tolerances",
    sec3Note: "Upper deviation es / lower deviation ei, in mm.",
    sec3Footnote:
      "Diameters: above the lower bound up to and including the upper bound. JS7 is ±IT7/2 per ISO 286-2, not rounded to whole µm. d9, f7, g6, h6 and h7 are computed from the ISO 286-1 formulas above 50 mm. * c11, k6, n6, p6 and s6 have no formula and stay limited to 50 mm. Reference only, not a substitute for the standard.",
    sourceHole: "RoyMech ISO 286-2 hole tolerances",
    sourceShaft: "RoyMech ISO 286-2 shaft tolerances",
    sourceMain: "RoyMech ISO 286-2",
  },
};

export function FitTolerancesCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [diameter, setDiameter] = useState(
    () => search.get("d") ?? readStoredDiameter({ min: 4, max: 3150 }),
  );
  const [fitId, setFitId] = useState(() => search.get("fit") ?? "H7/h6");
  const [mode, setMode] = useState(
    () => search.get("mode") ?? (search.has("rev0") || search.has("rev1") ? "clearance" : "fit"),
  );
  const [bounds, setBounds] = useState(() => [search.get("rev0") ?? "", search.get("rev1") ?? ""]);
  const byClearance = mode === "clearance";
  const tr = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const validFit = FITS.some((f) => f.id === fitId);
  const fitError = validFit
    ? undefined
    : locale === "nl"
      ? "Kies een ondersteunde passing."
      : "Choose a supported fit.";

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("d", diameter);
    next.set("fit", fitId);
    if (mode !== "fit" || search.has("mode") || bounds.some(Boolean)) next.set("mode", mode);
    bounds.forEach((value, i) => {
      if (value) next.set("rev" + i, value);
      else next.delete("rev" + i);
    });
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diameter, fitId, mode, bounds]);

  function onDia(v: string) {
    setDiameter(v);
    const n = parseQty(v);
    if (n != null && Number.isInteger(n)) storeDiameter(String(n));
  }

  const clearanceRange = (min: number, max: number) => {
    const range = clearanceRangeNl(min, max);
    return locale === "en" ? range.replaceAll(",", ".") : range;
  };
  const pairRange = (upper: number, lower: number) =>
    `${numberFor(locale, mmFromUm, upper)} / ${numberFor(locale, mmFromUm, lower)}`;
  const bandLabel = (band: (typeof BANDS)[number]) => (locale === "nl" ? band.label : band.labelEn);
  const fitUse = (f: (typeof FITS)[number]) => (locale === "nl" ? f.use : f.useEn);
  const kindText = (kind: { text: string; textEn: string }) =>
    locale === "nl" ? kind.text : kind.textEn;

  const dRaw = parseQty(diameter);
  const isEmpty = diameter.trim() === "";
  const diameterError =
    dRaw == null || dRaw <= 0 ? t.fillPositive : dRaw > 3150 ? t.fillRange : undefined;
  const d = dRaw != null && dRaw > 0 ? dRaw : Number.NaN;
  const result = Number.isFinite(d) ? computeFit(d, fitId) : null;
  const holeLimits = result ? absoluteLimits(d, result.ES, result.EI) : null;
  const shaftLimits = result ? absoluteLimits(d, result.es, result.ei) : null;
  const activeBand = Number.isFinite(d) ? bandIndex(d) : -1;
  const activeBandExtended = activeBand >= 0 && isExtendedBand(activeBand);
  const fitOutOfBandRange =
    validFit &&
    Number.isFinite(d) &&
    activeBand >= 0 &&
    activeBandExtended &&
    !fitExtendable(fitId);
  const disputedP6 = DISPUTED_P6_FIRST_BAND && activeBand === 0 && result?.fit.shaft === "p6";

  const [lower, upper] = bounds.map(parseQty);
  const reversed = lower !== null && upper !== null && lower > upper;
  const matches =
    byClearance && !diameterError && lower !== null && upper !== null && !reversed
      ? FITS.flatMap((f) => {
          if (DISPUTED_P6_FIRST_BAND && activeBand === 0 && f.shaft === "p6") return [];
          const r = computeFit(d, f.id);
          if (!r || r.minC < lower || r.maxC > upper) return [];
          const hole = absoluteLimits(d, r.ES, r.EI);
          const shaft = absoluteLimits(d, r.es, r.ei);
          if (shaft.min <= 0) return [];
          return [{ ...r, hole, shaft }];
        })
      : [];
  function limitsText({ min, max }: { min: number; max: number }, separator = " … ") {
    const format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 9,
      useGrouping: false,
    });
    return `${format.format(min)}${separator}${format.format(max)} mm`;
  }

  const copy = useMemo(() => {
    if (!result || !holeLimits || !shaftLimits) return "";
    return [
      t.copyLine(d, result.fit.id, bandLabel(result.band)),
      `${t.hole} ${result.fit.hole}  ${numberFor(locale, mmFromUm, result.ES)} / ${numberFor(locale, mmFromUm, result.EI)} mm  (${t.absoluteLimits}: ${limitsText(holeLimits, " / ")})`,
      `${t.shaft} ${result.fit.shaft}  ${numberFor(locale, mmFromUm, result.es)} / ${numberFor(locale, mmFromUm, result.ei)} mm  (${t.absoluteLimits}: ${limitsText(shaftLimits, " / ")})`,
      `${t.clearanceMinMax}  ${numberFor(locale, mmFromUm, result.minC)} … ${numberFor(locale, mmFromUm, result.maxC)} mm`,
      metaCopyLine(FIT_META, locale),
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, result, holeLimits, shaftLimits, locale]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <div
          className="my-4 flex flex-wrap gap-2"
          role="group"
          aria-label={tr("Wat wil je bepalen?", "What do you need?")}
        >
          {[
            ["fit", tr("Speling berekenen", "Calculate clearance")],
            ["clearance", tr("Passing zoeken", "Find a fit")],
          ].map(([id, label]) => (
            <button
              type="button"
              className="rounded-md border border-border-strong px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:text-accent"
              key={id}
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <Note>
          {byClearance
            ? tr(
                "Vul de toegestane speling in µm in. Het hele bereik van een voorkeurpassing moet binnen je grenzen vallen. Negatieve speling betekent overmaat.",
                "Enter the permitted clearance in µm. The full range of a preferred fit must lie within your limits. Negative clearance means interference.",
              )
            : t.intro}
        </Note>
        <div
          className={
            byClearance ? "mt-6 grid gap-4 sm:grid-cols-3" : "mt-6 grid gap-4 sm:grid-cols-2"
          }
        >
          <ValidatedNumField
            label={t.diameterLabel}
            id="fit-diameter"
            validateInitially={search.has("d")}
            value={diameter}
            onChange={onDia}
            error={diameterError}
          />
          {byClearance
            ? bounds.map((value, i) => {
                const error =
                  (i === 0 ? lower : upper) === null
                    ? tr("Vul een geldig getal in.", "Enter a valid number.")
                    : i === 1 && reversed
                      ? tr(
                          "Het maximum mag niet lager zijn dan het minimum.",
                          "Maximum cannot be below minimum.",
                        )
                      : undefined;
                return (
                  <ValidatedNumField
                    key={i}
                    id={i === 0 ? "fit-min" : "fit-max"}
                    label={i === 0 ? "Minimum (µm)" : "Maximum (µm)"}
                    value={value}
                    onChange={(v) =>
                      setBounds((prev) => prev.map((entry, j) => (i === j ? v : entry)))
                    }
                    validationVisible={reversed || value.trim() !== ""}
                    error={error}
                  />
                );
              })
            : mode === "fit" && (
                <Field label={t.fitLabel}>
                  <SelectInput
                    id="fit-select"
                    value={validFit ? fitId : ""}
                    onChange={setFitId}
                    aria-invalid={Boolean(fitError)}
                    aria-describedby={fitError ? "fit-selection-error" : undefined}
                  >
                    {!validFit && (
                      <option value="" disabled>
                        {locale === "nl" ? "Kies passing" : "Choose fit"}
                      </option>
                    )}
                    {FITS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.id}
                        {fitExtendable(f.id) ? "" : t.upTo50}
                      </option>
                    ))}
                  </SelectInput>
                  {fitError && (
                    <p id="fit-selection-error" role="alert" className="text-sm text-danger">
                      {fitError}
                    </p>
                  )}
                </Field>
              )}
        </div>

        {isEmpty ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.fillDiameter}
          </p>
        ) : diameterError ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {diameterError}
          </p>
        ) : byClearance ? (
          <div className="mt-5 text-sm" aria-live="polite">
            {activeBand === 0 && (
              <Note>
                {tr(
                  "Tot en met Ø3 mm is alleen H7/h6 beschikbaar. De betwiste p6-waarde is uitgesloten.",
                  "Up to and including Ø3 mm only H7/h6 is available. The disputed p6 value is excluded.",
                )}
              </Note>
            )}
            {activeBandExtended && (
              <Note>
                {t.extendedNote} {t.onlyTo50}
              </Note>
            )}
            {lower === null || upper === null ? (
              <Note>{tr("Vul beide spelingsgrenzen in.", "Enter both clearance limits.")}</Note>
            ) : reversed ? null : !matches.length ? (
              <Note>
                {tr(
                  "Geen beschikbare voorkeurpassing voldoet. Controleer de grenzen en de nominale diameter.",
                  "No available preferred fit meets these limits. Check the limits and nominal diameter.",
                )}
              </Note>
            ) : (
              <>
                <p className="text-muted">
                  {tr("Passende combinaties", "Matching fits")} · {matches.length} · {t.band}{" "}
                  {bandLabel(BANDS[activeBand])} mm
                </p>
                <ul className="my-3 grid gap-3 tabular-nums">
                  {matches.map(({ fit, minC, maxC, hole, shaft }) => (
                    <li key={fit.id} className="rounded-md border border-border-strong p-3">
                      <p className="font-semibold text-accent">
                        {fit.id} · {minC} … {maxC} µm
                      </p>
                      <p>
                        {t.hole} {fit.hole} · {limitsText(hole)}
                      </p>
                      <p>
                        {t.shaft} {fit.shaft} · {limitsText(shaft)}
                      </p>
                      <button
                        type="button"
                        className="mt-2 text-accent hover:underline"
                        onClick={() => {
                          setMode("fit");
                          setFitId(fit.id);
                        }}
                      >
                        {tr("Bekijk passing", "View fit")} {fit.id} →
                      </button>
                    </li>
                  ))}
                </ul>
                <CopyLink />
              </>
            )}
          </div>
        ) : mode !== "fit" ? (
          <p role="alert">{tr("Kies een rekenrichting.", "Select a calculation mode.")}</p>
        ) : fitError ? null : fitOutOfBandRange ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.noFormula(fitId, d, BANDS[activeBand] ? bandLabel(BANDS[activeBand]) : "")}
          </p>
        ) : !result ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.noBand(fitId, d)}
          </p>
        ) : (
          <>
            <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted">
              Ø {d} mm · {t.band} {bandLabel(result.band)} mm · <KindDot kind={result.kind.kind} />
              <span className="text-ink">{kindText(result.kind)}</span>
            </p>
            <ResultGrid
              items={[
                {
                  label: `${t.hole} ${result.fit.hole}`,
                  value: `${numberFor(locale, mmFromUm, result.ES)} / ${numberFor(locale, mmFromUm, result.EI)} mm`,
                },
                {
                  label: (
                    <>
                      {t.shaft} <span className="normal-case">{result.fit.shaft}</span>
                    </>
                  ),
                  value: `${numberFor(locale, mmFromUm, result.es)} / ${numberFor(locale, mmFromUm, result.ei)} mm`,
                },
                {
                  label: t.clearanceMinMax,
                  value: `${clearanceRange(result.minC, result.maxC)} mm`,
                },
              ]}
            />
            {holeLimits && shaftLimits ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <CadCallout
                  designation={`Ø${d}${result.fit.hole}`}
                  limits={`${limitsText(holeLimits, " / ")}`}
                  copyText={`Ø${d}${result.fit.hole} → ${limitsText(holeLimits, " / ")}`}
                />
                <CadCallout
                  designation={`Ø${d}${result.fit.shaft}`}
                  limits={`${limitsText(shaftLimits, " / ")}`}
                  copyText={`Ø${d}${result.fit.shaft} → ${limitsText(shaftLimits, " / ")}`}
                />
              </div>
            ) : null}
            <p className="mt-4 text-sm leading-relaxed text-muted">{fitUse(result.fit)}</p>
            {activeBandExtended ? <Note>{t.extendedNote}</Note> : null}
            {disputedP6 ? <Note>{t.disputedP6ShortNote}</Note> : null}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
            <p className="mt-4 text-sm">
              <Link to={`/tools/bearing-fits?d=${d}`} className="text-accent hover:underline">
                {t.chainToBearing}
              </Link>
            </p>
          </>
        )}
        <SourceMetaBadge meta={FIT_META} />
      </CalcPanel>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.sec1Title}
        </h2>
        <Note>{t.sec1Note}</Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thDiameter}</th>
                {FITS.map((f) => (
                  <th key={f.id} className="normal-case">
                    {f.id}
                    {fitExtendable(f.id) ? "" : " *"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BANDS.map((band, i) => (
                <tr key={band.label} className={i === activeBand ? "is-active" : ""}>
                  <th scope="row">{bandLabel(band)}</th>
                  {FITS.map((f) => {
                    const r = computeFit(band.to, f.id);
                    return <td key={f.id}>{r ? clearanceRange(r.minC, r.maxC) : "—"}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.roymech.co.uk/Useful_Tables/ISO_Tolerances/ISO_286_2H.html">
          {t.sourceMain}
        </SourceLink>
        <p className="mt-1 text-xs leading-relaxed text-subtle">{t.onlyTo50}</p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.whenWhichFit}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {FITS.map((f) => {
            const live = Number.isFinite(d) ? computeFit(d, f.id) : null;
            const kind = live?.kind.kind ?? f.kind;
            return (
              <article key={f.id} className="rounded-lg border border-border bg-surface p-4">
                <p className="flex items-center gap-2 font-mono text-sm text-ink">
                  <KindDot kind={kind} />
                  {f.id}
                  {live ? (
                    <span className="font-sans text-muted">· {kindText(live.kind)}</span>
                  ) : null}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{fitUse(f)}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.sec2Title}
        </h2>
        <Note>{t.sec2Note}</Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thDiameter}</th>
                {HOLE_FIELDS.map((k) => (
                  <th key={k}>
                    {k}
                    {holeExtendable(k) ? "" : " *"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BANDS.map((band, i) => (
                <tr key={band.label} className={i === activeBand ? "is-active" : ""}>
                  <th scope="row">{bandLabel(band)}</th>
                  {HOLE_FIELDS.map((k) => {
                    const dev = holeDeviationAt(k, i);
                    return <td key={k}>{dev ? pairRange(dev.ES, dev.EI) : "—"}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.roymech.co.uk/Useful_Tables/ISO_Tolerances/ISO_286_2H.html">
          {t.sourceHole}
        </SourceLink>
        <p className="mt-1 text-xs leading-relaxed text-subtle">{t.sec2Footnote}</p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.sec3Title}
        </h2>
        <Note>{t.sec3Note}</Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thDiameter}</th>
                {SHAFT_FIELDS.map((k) => (
                  <th key={k} className="normal-case">
                    {k}
                    {shaftExtendable(k) ? "" : " *"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BANDS.map((band, i) => (
                <tr key={band.label} className={i === activeBand ? "is-active" : ""}>
                  <th scope="row">{bandLabel(band)}</th>
                  {SHAFT_FIELDS.map((k) => {
                    const dev = shaftDeviationAt(k, i);
                    const flagged = DISPUTED_P6_FIRST_BAND && i === 0 && k === "p6";
                    return (
                      <td key={k} className={flagged ? "text-danger" : undefined}>
                        {dev ? pairRange(dev.es, dev.ei) : "—"}
                        {flagged ? " †" : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.roymech.co.uk/Useful_Tables/ISO_Tolerances/ISO_286_2s.html">
          {t.sourceShaft}
        </SourceLink>
        <p className="mt-1 text-xs leading-relaxed text-subtle">{t.sec3Footnote}</p>
        <p className="mt-1 text-xs leading-relaxed text-danger">† {t.disputedP6Note}</p>
      </section>
    </>
  );
}
