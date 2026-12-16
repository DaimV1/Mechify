import { numberFor } from "@/lib/i18n/number";
import { ReverseCheck } from "@/components/toolkit/reverse-check";
import { BearingFitChart, SchemaPanel } from "@/components/toolkit/schema";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  BEARING_SIDES,
  housingClassFor,
  housingFitAt,
  HOUSING_BEARING_CLASSES,
  LOAD_CLASSES,
  shaftClassFor,
  shaftFitAt,
  SHAFT_BEARING_CLASSES,
  type BearingSide,
  type LoadClass,
} from "@/lib/calculators/bearing-fits";
import { useLocale } from "@/lib/i18n/locale-context";
import { readStoredDiameter, storeDiameter } from "@/lib/tools";
import { absoluteLimits, fmtAbsolute } from "@/lib/calculators/iso286";
import {
  CadCallout,
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  parseWholeMm,
  ResultGrid,
  SelectInput,
  SourceBadge,
  WholeMmInput,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

const BEARING_META: EngineeringSourceMeta = {
  basisType: "catalogue",
  reference:
    "Simplified guideline from published bearing-manufacturer selection criteria (SKF-style) · ISO 286 deviations",
  status: "vendor-current",
  checkedDate: "2026-09-17",
  validityRange: {
    nl: "Groefkogellagers, cilindrische boring, Ø ≤ 50 mm",
    en: "Deep-groove ball bearings, cylindrical bore, Ø ≤ 50 mm",
  },
  assumptions: {
    nl: "Roterende binnenring / stilstaande buitenring met puntbelasting. Houdt geen rekening met asmateriaal, warmteontwikkeling of een meeroterende buitenring — raadpleeg de volledige selectietabel van de lagerfabrikant voor die gevallen.",
    en: "Rotating inner ring / stationary outer ring with point load. Does not account for shaft material, heat build-up, or a co-rotating outer ring — consult the bearing manufacturer's full selection table for those cases.",
  },
};

const T = {
  nl: {
    heading: "Lagerpassing bij as-Ø en lager-buitendiameter",
    intro:
      "Groefkogellagers, cilindrische boring, tot Ø50 mm. As-Ø en lager-buitendiameter D zijn twee verschillende maten — zoek D op in de lagercatalogus (bijv. 6204: d=20 mm, D=47 mm).",
    diameter: "As-Ø / lagerboring d (mm)",
    housingDiameter: "Lager-buitendiameter D (mm)",
    housingDiameterHint: "Niet de as-Ø — de buitendiameter van het gekozen lager (lagercatalogus).",
    load: "Belasting",
    loadPlaceholder: "Kies een belastingsklasse",
    loadError: "Kies een belastingsklasse uit de lijst om de lagerpassingen te bepalen.",
    position: "Lagerpositie",
    sidePlaceholder: "Kies een lagerpositie",
    sideError: "Kies een lagerpositie uit de lijst om de lagerpassingen te bepalen.",
    fillDiameter: "Vul een as-Ø en lager-buitendiameter D in.",
    shaftEmpty: "Vul een as-Ø in hele mm in.",
    shaftInvalid: "Vul een geldige as-Ø in hele mm in.",
    noData: (d: number) => `Geen gegevens voor Ø${d} mm — het bereik is 0 t/m 50 mm.`,
    noDataHousing: (D: number) =>
      `Geen behuizingsgegevens voor D=${D} mm — het bereik is 0 t/m 50 mm. Vul de werkelijke lager-buitendiameter in.`,
    shaft: "As",
    housing: "Behuizing (D)",
    guideTitle: "Selectiegids (vereenvoudigd)",
    thLoad: "Belasting",
    thShaftClass: "As-klasse",
    thHousingFixed: "Behuizing — vast",
    thHousingFloating: "Behuizing — los",
    thBounds: "Bovenmaat / ondermaat",
    thHousingClass: "Behuizing-klasse",
    sourceBadge:
      "Vereenvoudigde richtlijn op basis van de algemene selectiecriteria die lagerfabrikanten (o.a. SKF) publiceren. Numerieke afwijkingen via de ISO 286-tabellen van de passingen-tool. Raadpleeg de lagercatalogus voor de volledige selectietabel.",
    copy: (
      d: number,
      housingD: number,
      load: string,
      side: string,
      shaftClass: string,
      shaftRange: string,
      housingClass: string,
      housingRange: string,
      shaftAbs: string,
      housingAbs: string,
    ) =>
      [
        `As Ø${d} mm, lager-buitendiameter D=${housingD} mm, ${load} belasting, ${side} zijde`,
        `As: ${shaftClass} → ${shaftRange} mm (absoluut: ${shaftAbs} mm)`,
        `Behuizing (D=${housingD} mm): ${housingClass} → ${housingRange} mm (absoluut: ${housingAbs} mm)`,
      ].join("\n"),
  },
  en: {
    heading: "Bearing fit at shaft Ø and bearing outside diameter",
    intro:
      "Deep groove ball bearings, cylindrical bore, up to Ø50 mm. Shaft Ø and bearing outside diameter D are two different dimensions — look up D in the bearing catalog (e.g. 6204: d=20 mm, D=47 mm).",
    diameter: "Shaft Ø / bearing bore d (mm)",
    housingDiameter: "Bearing outside diameter D (mm)",
    housingDiameterHint:
      "Not the shaft Ø — the outside diameter of the selected bearing (bearing catalog).",
    load: "Load",
    loadPlaceholder: "Choose a load class",
    loadError: "Choose a load class from the list to determine the bearing fits.",
    position: "Bearing position",
    sidePlaceholder: "Choose a bearing position",
    sideError: "Choose a bearing position from the list to determine the bearing fits.",
    fillDiameter: "Enter a shaft Ø and a bearing outside diameter D.",
    shaftEmpty: "Enter a shaft Ø in whole mm.",
    shaftInvalid: "Enter a valid shaft Ø in whole mm.",
    noData: (d: number) => `No data for Ø${d} mm — the range is 0 to 50 mm.`,
    noDataHousing: (D: number) =>
      `No housing data for D=${D} mm — the range is 0 to 50 mm. Enter the bearing's actual outside diameter.`,
    shaft: "Shaft",
    housing: "Housing (D)",
    guideTitle: "Selection guide (simplified)",
    thLoad: "Load",
    thShaftClass: "Shaft class",
    thHousingFixed: "Housing — fixed",
    thHousingFloating: "Housing — floating",
    thBounds: "Upper / lower deviation",
    thHousingClass: "Housing class",
    sourceBadge:
      "Simplified guideline based on the general selection criteria published by bearing manufacturers (SKF, among others). Numeric deviations via the fits tool's ISO 286 tables. Consult the bearing catalog for the full selection table.",
    copy: (
      d: number,
      housingD: number,
      load: string,
      side: string,
      shaftClass: string,
      shaftRange: string,
      housingClass: string,
      housingRange: string,
      shaftAbs: string,
      housingAbs: string,
    ) =>
      [
        `Shaft Ø${d} mm, bearing outside diameter D=${housingD} mm, ${load} load, ${side} side`,
        `Shaft: ${shaftClass} → ${shaftRange} mm (absolute: ${shaftAbs} mm)`,
        `Housing (D=${housingD} mm): ${housingClass} → ${housingRange} mm (absolute: ${housingAbs} mm)`,
      ].join("\n"),
  },
};

export function BearingFitsCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [diameter, setDiameter] = useState(
    () => search.get("d") ?? readStoredDiameter({ min: 1, max: 50 }),
  );
  const [housingDiameter, setHousingDiameter] = useState(() => search.get("D") ?? "");
  const [load, setLoad] = useState<LoadClass>((search.get("load") as LoadClass) ?? "normaal");
  const [side, setSide] = useState<BearingSide>((search.get("side") as BearingSide) ?? "vast");

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("d", diameter);
    if (housingDiameter) next.set("D", housingDiameter);
    else next.delete("D");
    next.set("load", load);
    next.set("side", side);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diameter, housingDiameter, load, side]);

  function onDia(v: string) {
    setDiameter(v);
    const next = parseWholeMm(v);
    if (next.status === "ok") storeDiameter(String(next.mm));
  }

  const parsed = parseWholeMm(diameter);
  const d = parsed.status === "ok" ? parsed.mm : Number.NaN;
  const parsedHousing = parseWholeMm(housingDiameter);
  const D = parsedHousing.status === "ok" ? parsedHousing.mm : Number.NaN;

  const validLoad = LOAD_CLASSES.some((item) => item.id === load);
  const selectedLoad = validLoad ? load : null;
  const validSide = BEARING_SIDES.some((item) => item.id === side);
  const selectedSide = validSide ? side : null;
  const shaftClass = selectedLoad && Number.isFinite(d) ? shaftClassFor(selectedLoad, d) : null;
  const housingClass =
    selectedLoad && selectedSide ? housingClassFor(selectedLoad, selectedSide) : null;
  const shaftFit = shaftClass && Number.isFinite(d) ? shaftFitAt(d, shaftClass) : null;
  const housingFit = housingClass && Number.isFinite(D) ? housingFitAt(D, housingClass) : null;
  const shaftError =
    parsed.status === "empty"
      ? diameter.trim() === ""
        ? t.shaftEmpty
        : t.shaftInvalid
      : validLoad && !shaftFit
        ? t.noData(d)
        : undefined;
  const shaftLimits = shaftFit ? absoluteLimits(d, shaftFit.es, shaftFit.ei) : null;
  const housingLimits = housingFit ? absoluteLimits(D, housingFit.ES, housingFit.EI) : null;
  const loadLabel = (l: { label: string; labelEn: string }) =>
    locale === "nl" ? l.label : l.labelEn;
  const sideLabel = (s: { label: string; labelEn: string }) =>
    locale === "nl" ? s.label : s.labelEn;

  const copy = useMemo(() => {
    if (!shaftClass || !housingClass || !shaftFit || !housingFit || !shaftLimits || !housingLimits)
      return "";
    const loadObj = LOAD_CLASSES.find((l) => l.id === load);
    const sideObj = BEARING_SIDES.find((s) => s.id === side);
    return [
      t.copy(
        d,
        D,
        loadObj ? loadLabel(loadObj) : load,
        sideObj ? sideLabel(sideObj) : side,
        shaftClass,
        (locale === "en" ? shaftFit.range.replaceAll(",", ".") : shaftFit.range),
        housingClass,
        (locale === "en" ? housingFit.range.replaceAll(",", ".") : housingFit.range),
        `${numberFor(locale, fmtAbsolute, shaftLimits.min)} / ${numberFor(locale, fmtAbsolute, shaftLimits.max)}`,
        `${numberFor(locale, fmtAbsolute, housingLimits.min)} / ${numberFor(locale, fmtAbsolute, housingLimits.max)}`,
      ),
      metaCopyLine(BEARING_META, locale),
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    shaftClass,
    shaftFit,
    housingFit,
    shaftLimits,
    housingLimits,
    d,
    D,
    load,
    side,
    housingClass,
    locale,
  ]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <Note>{t.intro}</Note>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <Field label={t.diameter}>
            <WholeMmInput
              id="bearing-diameter"
              value={diameter}
              onChange={onDia}
              aria-invalid={Boolean(shaftError)}
              aria-describedby={shaftError ? "bearing-diameter-error" : undefined}
            />
          </Field>
          <Field label={t.housingDiameter}>
            <WholeMmInput
              id="bearing-housing-diameter"
              value={housingDiameter}
              onChange={setHousingDiameter}
            />
          </Field>
          <Field label={t.load}>
            <SelectInput
              id="bearing-load"
              value={validLoad ? load : ""}
              onChange={(v) => setLoad(v as LoadClass)}
              aria-invalid={!validLoad || undefined}
              aria-describedby={!validLoad ? "bearing-load-error" : undefined}
            >
              {!validLoad && (
                <option value="" disabled>
                  {t.loadPlaceholder}
                </option>
              )}
              {LOAD_CLASSES.map((l) => (
                <option key={l.id} value={l.id}>
                  {loadLabel(l)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.position}>
            <SelectInput
              id="bearing-side"
              value={validSide ? side : ""}
              onChange={(v) => setSide(v as BearingSide)}
              aria-invalid={!validSide || undefined}
              aria-describedby={!validSide ? "bearing-side-error" : undefined}
            >
              {!validSide && (
                <option value="" disabled>
                  {t.sidePlaceholder}
                </option>
              )}
              {BEARING_SIDES.map((s) => (
                <option key={s.id} value={s.id}>
                  {sideLabel(s)}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <p className="mt-2 text-xs text-subtle">{t.housingDiameterHint}</p>
        {shaftError && (
          <p id="bearing-diameter-error" className="mt-5 text-sm text-danger" role="alert">
            {shaftError}
          </p>
        )}
        {!validLoad && (
          <p id="bearing-load-error" className="mt-5 text-sm text-muted" role="status">
            {t.loadError}
          </p>
        )}
        {!validSide && (
          <p id="bearing-side-error" className="mt-5 text-sm text-muted" role="status">
            {t.sideError}
          </p>
        )}

        {!validLoad || !validSide || shaftError ? null : parsedHousing.status === "empty" ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.fillDiameter}
          </p>
        ) : !shaftFit ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.noData(d)}
          </p>
        ) : !housingFit ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.noDataHousing(D)}
          </p>
        ) : (
          <>
            <ResultGrid
              items={[
                {
                  label: (
                    <>
                      {t.shaft} — <span className="normal-case">{shaftClass}</span>
                    </>
                  ),
                  value: `${(locale === "en" ? shaftFit.range.replaceAll(",", ".") : shaftFit.range)} mm`,
                },
                { label: `${t.housing} — ${housingClass}`, value: `${(locale === "en" ? housingFit.range.replaceAll(",", ".") : housingFit.range)} mm` },
              ]}
            />
            {shaftLimits && housingLimits ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <CadCallout
                  designation={`Ø${d}${shaftClass}`}
                  limits={`${numberFor(locale, fmtAbsolute, shaftLimits.min)} / ${numberFor(locale, fmtAbsolute, shaftLimits.max)} mm`}
                  copyText={`Ø${d}${shaftClass} → ${numberFor(locale, fmtAbsolute, shaftLimits.min)} / ${numberFor(locale, fmtAbsolute, shaftLimits.max)} mm`}
                />
                <CadCallout
                  designation={`Ø${D}${housingClass}`}
                  limits={`${numberFor(locale, fmtAbsolute, housingLimits.min)} / ${numberFor(locale, fmtAbsolute, housingLimits.max)} mm`}
                  copyText={`Ø${D}${housingClass} → ${numberFor(locale, fmtAbsolute, housingLimits.min)} / ${numberFor(locale, fmtAbsolute, housingLimits.max)} mm`}
                />
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
          </>
        )}
        <SourceMetaBadge meta={BEARING_META} />
        <ReverseCheck
          title={
            locale === "nl"
              ? "Gemeten zittingen toetsen aan gekozen advies"
              : "Check measured seats against selected recommendation"
          }
          labels={[
            locale === "nl" ? "As (mm)" : "Shaft (mm)",
            locale === "nl" ? "Huis (mm)" : "Housing (mm)",
          ]}
          evaluate={([a, b]) => {
            if (!shaftLimits || !housingLimits || shaftError) return [];
            const status = (pass: boolean) =>
              pass
                ? locale === "nl"
                  ? "binnen grens"
                  : "within limits"
                : locale === "nl"
                  ? "buiten grens"
                  : "outside limits";
            return [
              shaftClass + " · " + status(a >= shaftLimits.min && a <= shaftLimits.max),
              housingClass + " · " + status(b >= housingLimits.min && b <= housingLimits.max),
            ];
          }}
        />
      </CalcPanel>
      <SchemaPanel
        caption={
          locale === "en"
            ? "Technical diagram · dimensions in mm · schematic, not to scale"
            : "Technisch schema · maten in mm · schematisch, niet op schaal"
        }
      >
        <BearingFitChart
          bandIndex={0}
          shaft={validSide ? (shaftClass ?? undefined) : undefined}
          hole={housingClass ?? undefined}
        />
      </SchemaPanel>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.guideTitle}
        </h2>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thLoad}</th>
                <th>{t.thShaftClass}</th>
                <th>{t.thHousingFixed}</th>
                <th>{t.thHousingFloating}</th>
              </tr>
            </thead>
            <tbody>
              {LOAD_CLASSES.map((l) => (
                <tr key={l.id} className={l.id === load ? "is-active" : ""}>
                  <th scope="row" className="normal-case">
                    {loadLabel(l)}
                  </th>
                  <td>{Number.isFinite(d) ? shaftClassFor(l.id, d) : shaftClassFor(l.id, 20)}</td>
                  <td>{housingClassFor(l.id, "vast")}</td>
                  <td>{housingClassFor(l.id, "los")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="table-scroll" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thShaftClass}</th>
                  <th>{t.thBounds}</th>
                </tr>
              </thead>
              <tbody>
                {SHAFT_BEARING_CLASSES.map((c) => {
                  const fit = Number.isFinite(d) ? shaftFitAt(d, c) : null;
                  return (
                    <tr key={c} className={c === shaftClass ? "is-active" : ""}>
                      <th scope="row" className="normal-case">
                        {c}
                      </th>
                      <td>{fit ? `${(locale === "en" ? fit.range.replaceAll(",", ".") : fit.range)} mm` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="table-scroll" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thHousingClass}</th>
                  <th>{t.thBounds}</th>
                </tr>
              </thead>
              <tbody>
                {HOUSING_BEARING_CLASSES.map((c) => {
                  const fit = Number.isFinite(D) ? housingFitAt(D, c) : null;
                  return (
                    <tr key={c} className={c === housingClass ? "is-active" : ""}>
                      <th scope="row" className="normal-case">
                        {c}
                      </th>
                      <td>{fit ? `${(locale === "en" ? fit.range.replaceAll(",", ".") : fit.range)} mm` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <SourceBadge>{t.sourceBadge}</SourceBadge>
      </section>
    </>
  );
}
