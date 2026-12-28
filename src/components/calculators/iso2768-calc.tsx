import { numberFor } from "@/lib/i18n/number";
import { parseQty, formatQty } from "@/lib/toolkit/units";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ANGULAR_BANDS,
  fmtAngle,
  fmtGeoZone,
  fmtIso2768,
  GEO_CLASSES,
  LINEAR_BANDS,
  LINEAR_CLASSES,
  LINEAR_SIZE_MIN,
  lookupAngular,
  lookupLinear,
  lookupPerpendicularity,
  lookupRadiusChamfer,
  lookupStraightnessFlatness,
  lookupSymmetry,
  PERPENDICULARITY_BANDS,
  RADIUS_CHAMFER_BANDS,
  RUNOUT,
  STRAIGHTNESS_FLATNESS_BANDS,
  SYMMETRY_BANDS,
  type GeoClass,
  type LinearClass,
} from "@/lib/calculators/iso2768";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Note,
  ValidatedNumField,
  ResultGrid,
  SelectInput,
  SourceBadge,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";
import { normalizeIso2768LegacyParams } from "@/lib/legacy-routes";

// Both 1989 editions are legacy references. Do not apply their tables to ISO 2768:2026.
const DIMENSIONAL_META: EngineeringSourceMeta = {
  basisType: "standard",
  reference: "ISO 2768-1:1989",
  status: "withdrawn-legacy",
  checkedDate: "2026-12-17",
  validityRange: {
    nl: "Tabellen 1-3, lineaire/hoekmaten zonder individuele toleranties",
    en: "Tables 1-3, linear/angular sizes without individual tolerances",
  },
  assumptions: {
    nl: "ISO 2768-1:1989 is ingetrokken en vervangen door ISO 2768:2026. Gebruik deze tabellen alleen voor tekeningen die de editie uit 1989 voorschrijven.",
    en: "ISO 2768-1:1989 was withdrawn and replaced by ISO 2768:2026. Use these tables only for drawings specifying the 1989 edition.",
  },
  sourceUrl: "https://www.iso.org/standard/7748.html",
};

const GEOMETRIC_META: EngineeringSourceMeta = {
  basisType: "standard",
  reference: "ISO 2768-2:1989",
  status: "withdrawn-legacy",
  checkedDate: "2026-09-17",
  validityRange: {
    nl: "Tabellen 1-4, geometrische tolerantieklassen H/K/L",
    en: "Tables 1-4, geometric tolerance classes H/K/L",
  },
  assumptions: {
    nl: "ISO 2768-2:1989 is ingetrokken. ISO 22081:2021 is het huidige algemene GPS-raamwerk dat deze vervangt — gebruik deze H/K/L-klassen alleen om bestaande tekeningen te interpreteren, niet voor nieuwe ontwerpen.",
    en: "ISO 2768-2:1989 is withdrawn. ISO 22081:2021 is the current general geometrical specifications framework that replaces it — use these H/K/L classes only to interpret existing drawings, not for new designs.",
  },
  sourceUrl: "https://www.iso.org/standard/72514.html",
};

const T = {
  nl: {
    heading: "Lineaire en hoekmaten (ISO 2768-1:1989 — vervallen)",
    intro:
      "Titelblok-tolerantieklasse voor maten zonder individuele toleranties. Kies de klasse en vul een maat in.",
    toleranceClass: "Tolerantieklasse",
    positiveInput: "Vul een geldig getal groter dan 0 in.",
    invalidSizeCopy:
      "Lineaire en radius-/afschuiningstoleranties ontbreken: corrigeer de nominale maat.",
    invalidLegCopy: "Hoektolerantie ontbreekt: corrigeer de lengte van het kortste been.",
    invalidLengthCopy: "Rechtheid ontbreekt. Controleer de lijnlengte.",
    geoClassError: "Kies een geldige geometrische tolerantieklasse (H, K of L).",
    invalidGeoCopy: "Geometrische toleranties ontbreken: kies een geldige klasse (H, K of L).",
    classError: "Kies een geldige tolerantieklasse (f, m, c of v).",
    invalidCopy: "Dimensionele toleranties ontbreken: kies een geldige klasse (f, m, c of v).",
    nominalSize: "Nominale maat (mm)",
    legLength: "Lengte kortste been (mm, voor hoek)",
    linearSize: "Lineaire maat",
    radiusChamfer: "Radius / afschuining",
    angularSize: "Hoekmaat",
    belowMin: (min: number) =>
      `ISO 2768-1 Tabel 1/2 begint bij ${min} mm — geen algemene tolerantie voor lineaire maat/radius/afschuining onder deze grens. Geef voor kleinere maten een individuele tolerantie op.`,
    thSize: "Maat (mm)",
    table1Note: (cls: string) =>
      `ISO 2768-1 Tabel 1, toegestane afwijking lineaire maten (mm). Klasse actief: ${cls}.`,
    thRadiusChamfer: "Radius / afschuining (mm)",
    table2Note: "ISO 2768-1 Tabel 2.",
    thLeg: "Been (mm)",
    table3Note: "ISO 2768-1 Tabel 3, o.b.v. lengte kortste been van de hoek.",
    geoHeading: "Geometrische toleranties (ISO 2768-2:1989 — vervallen)",
    geoIntro:
      "Rechtheid/vlakheid, loodrechtheid, symmetrie en rondloop zonder individuele aanduiding — klassen H, K, L.",
    geoZoneNote:
      "Deze waarden zijn de totale breedte van de tolerantiezone, geen ±afwijking — een vlakheid van 0,2 mm betekent dat het hele oppervlak binnen een zone van 0,2 mm dik moet liggen, niet ±0,2 mm rond een nominale waarde.",
    classLabel: "Klasse",
    nominalLength: "Rechtheid · lijnlengte (mm)",
    straightness: "Rechtheid",
    flatness: "Vlakheid",
    perpendicularity: "Loodrechtheid",
    symmetry: "Symmetrie",
    runout: "Rondloop (onafh. van lengte)",
    thStraightness: "Rechtheid/vlakheid (mm)",
    thPerpendicularity: "Loodrechtheid (mm)",
    thSymmetry: "Symmetrie (mm)",
    geometryTablesNote:
      "ISO 2768-2, Tabellen 1-4. Rondloop heeft één waarde per klasse, onafhankelijk van lengte.",
    sourceBadge:
      "Tabelwaarden getranscribeerd van veelgebruikte, publiek gepubliceerde samenvattingen van ISO 2768-1/-2. Verifieer tegen de originele norm voor contractueel bindende tekeningen.",
    copyLinear: (size: string, cls: string, dev: string) =>
      `Ø/L ${size} mm, klasse ${cls}: lineair ${dev} mm`,
    copyRadius: (dev: string) => `Radius/afschuining: ${dev} mm`,
    copyAngle: (leg: string, cls: string, angle: string) =>
      `Hoek (been ${leg} mm), klasse ${cls}: ${angle}`,
    copyForm: (name: string, len: string, cls: string, dev: string) =>
      `${name} (${len} mm), klasse ${cls}: totale zone ${dev} mm (geen ±)`,
    copyPerp: (len: string, cls: string, dev: string) =>
      `Loodrechtheid (${len} mm), klasse ${cls}: totale zone ${dev} mm (geen ±)`,
    copySym: (len: string, cls: string, dev: string) =>
      `Symmetrie (${len} mm), klasse ${cls}: totale zone ${dev} mm (geen ±)`,
    copyRunout: (cls: string, dev: string) =>
      `Rondloop, klasse ${cls}: totale zone ${dev} mm (geen ±, onafh. van lengte)`,
  },
  en: {
    heading: "Linear and angular dimensions (ISO 2768-1:1989 — withdrawn)",
    intro:
      "Title-block tolerance class for dimensions without individual tolerances. Choose the class and enter a dimension.",
    toleranceClass: "Tolerance class",
    positiveInput: "Enter a valid number greater than 0.",
    invalidSizeCopy: "Linear and radius/chamfer tolerances omitted: correct the nominal size.",
    invalidLegCopy: "Angular tolerance omitted: correct the shortest leg length.",
    invalidLengthCopy: "Straightness omitted. Check the line length.",
    geoClassError: "Select a valid geometric tolerance class (H, K or L).",
    invalidGeoCopy: "Geometric tolerances omitted: select a valid class (H, K or L).",
    classError: "Select a valid tolerance class (f, m, c or v).",
    invalidCopy: "Dimensional tolerances omitted: select a valid class (f, m, c or v).",
    nominalSize: "Nominal size (mm)",
    legLength: "Shorter leg length (mm, for angle)",
    linearSize: "Linear size",
    radiusChamfer: "Radius / chamfer",
    angularSize: "Angular size",
    belowMin: (min: number) =>
      `ISO 2768-1 Table 1/2 starts at ${min} mm — no general tolerance for linear size/radius/chamfer below this limit. Specify an individual tolerance for smaller sizes.`,
    thSize: "Size (mm)",
    table1Note: (cls: string) =>
      `ISO 2768-1 Table 1, permissible deviation of linear sizes (mm). Active class: ${cls}.`,
    thRadiusChamfer: "Radius / chamfer (mm)",
    table2Note: "ISO 2768-1 Table 2.",
    thLeg: "Leg (mm)",
    table3Note: "ISO 2768-1 Table 3, based on the length of the shorter leg of the angle.",
    geoHeading: "Geometric tolerances (ISO 2768-2:1989 — withdrawn)",
    geoIntro:
      "Straightness/flatness, perpendicularity, symmetry and circular run-out without individual indication — classes H, K, L.",
    geoZoneNote:
      "These values are the total width of the tolerance zone, not a ± deviation — a flatness of 0.2 mm means the whole surface must lie within a 0.2 mm thick zone, not ±0.2 mm around a nominal value.",
    classLabel: "Class",
    nominalLength: "Straightness · line length (mm)",
    straightness: "Straightness",
    flatness: "Flatness",
    perpendicularity: "Perpendicularity",
    symmetry: "Symmetry",
    runout: "Circular run-out (length-independent)",
    thStraightness: "Straightness/flatness (mm)",
    thPerpendicularity: "Perpendicularity (mm)",
    thSymmetry: "Symmetry (mm)",
    geometryTablesNote:
      "ISO 2768-2, Tables 1-4. Circular run-out has one value per class, independent of length.",
    sourceBadge:
      "Table values transcribed from commonly used, publicly published summaries of ISO 2768-1/-2. Verify against the original standard for contractually binding drawings.",
    copyLinear: (size: string, cls: string, dev: string) =>
      `Ø/L ${size} mm, class ${cls}: linear ${dev} mm`,
    copyRadius: (dev: string) => `Radius/chamfer: ${dev} mm`,
    copyAngle: (leg: string, cls: string, angle: string) =>
      `Angle (leg ${leg} mm), class ${cls}: ${angle}`,
    copyForm: (name: string, len: string, cls: string, dev: string) =>
      `${name} (${len} mm), class ${cls}: total zone ${dev} mm (not ±)`,
    copyPerp: (len: string, cls: string, dev: string) =>
      `Perpendicularity (${len} mm), class ${cls}: total zone ${dev} mm (not ±)`,
    copySym: (len: string, cls: string, dev: string) =>
      `Symmetry (${len} mm), class ${cls}: total zone ${dev} mm (not ±)`,
    copyRunout: (cls: string, dev: string) =>
      `Circular run-out, class ${cls}: total zone ${dev} mm (not ±, length-independent)`,
  },
};

export function Iso2768Calc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const tr = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [mode, setMode] = useState(
    search.get("mode") ?? (search.has("rev0") ? "search" : "lookup"),
  );
  const searching = mode === "search";
  const lookup = mode === "lookup";
  const [deviation, setDeviation] = useState(search.get("rev0") ?? "");
  const normalizedSearch = normalizeIso2768LegacyParams(search);
  const [linearClass, setLinearClass] = useState(normalizedSearch.get("lc") ?? "m");
  const validLinearClass: LinearClass | undefined = LINEAR_CLASSES.find(
    (item) => item.id === linearClass,
  )?.id;
  const classError = validLinearClass === undefined ? t.classError : undefined;
  const [size, setSize] = useState(normalizedSearch.get("d") ?? "50");
  const [legLength, setLegLength] = useState(normalizedSearch.get("leg") ?? "50");
  const [geoClass, setGeoClass] = useState(normalizedSearch.get("gc") ?? "K");
  const validGeoClass: GeoClass | undefined = GEO_CLASSES.find((item) => item.id === geoClass)?.id;
  const geoClassError = validGeoClass === undefined ? t.geoClassError : undefined;
  const [geoLength, setGeoLength] = useState(normalizedSearch.get("gl") ?? "100");

  // A legacy gl is a single length, not evidence for the other three features.
  const [flat, setFlat] = useState(search.get("gf") ?? "");
  const [perp, setPerp] = useState(search.get("gp") ?? "");
  const [sym, setSym] = useState(search.get("gs") ?? "");
  useEffect(() => {
    const next = normalizeIso2768LegacyParams(search);
    next.set("lc", linearClass);
    next.set("d", size);
    next.set("leg", legLength);
    next.set("gc", geoClass);
    next.set("gl", geoLength);
    for (const [key, value] of [
      ["gf", flat],
      ["gp", perp],
      ["gs", sym],
    ]) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (lookup && !deviation) next.delete("mode");
    else next.set("mode", mode);
    if (deviation) next.set("rev0", deviation);
    else next.delete("rev0");
    navigate({ search: next.toString(), hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linearClass, size, legLength, geoClass, geoLength, flat, perp, sym, mode, deviation]);

  const parsedSize = parseQty(size);
  const sizeError =
    parsedSize == null || parsedSize <= 0
      ? t.positiveInput
      : parsedSize < LINEAR_SIZE_MIN
        ? t.belowMin(LINEAR_SIZE_MIN)
        : undefined;
  const d = sizeError ? null : parsedSize;
  const linearRow = d != null ? lookupLinear(d) : null;
  const deviationValue = parseQty(deviation);
  const deviationError =
    deviationValue === null || deviationValue < 0
      ? tr("Vul een afwijking van 0 mm of meer in.", "Enter a deviation of 0 mm or more.")
      : undefined;
  const searchSizeError =
    sizeError ??
    (!linearRow ? tr("Tabel 1 eindigt bij 4000 mm.", "Table 1 ends at 4000 mm.") : undefined);
  const matches =
    searching && d !== null && linearRow && deviationValue !== null
      ? LINEAR_CLASSES.flatMap(({ id, label, labelEn }) => {
          const dev = linearRow[id];
          if (dev === null || dev > deviationValue) return [];
          const limits = formatQty(d - dev, locale) + " … " + formatQty(d + dev, locale);
          return [
            {
              id,
              text:
                tr(label, labelEn) +
                " · " +
                numberFor(locale, fmtIso2768, dev) +
                " mm · " +
                limits +
                " mm",
            },
          ];
        })
      : [];
  const radiusRow = d != null ? lookupRadiusChamfer(d) : null;
  const linearDev = linearRow && validLinearClass ? linearRow[validLinearClass] : null;
  const radiusDev = radiusRow && validLinearClass ? radiusRow[validLinearClass] : null;

  const parsedLeg = parseQty(legLength);
  const legError = parsedLeg == null || parsedLeg <= 0 ? t.positiveInput : undefined;
  const leg = legError ? null : parsedLeg;
  const angularRow = leg != null ? lookupAngular(leg) : null;
  const angularDev = angularRow && validLinearClass ? angularRow[validLinearClass] : null;

  const straightRow = lookupStraightnessFlatness(parseQty(geoLength) ?? NaN);
  const flatRow = lookupStraightnessFlatness(parseQty(flat) ?? NaN);
  const perpRow = lookupPerpendicularity(parseQty(perp) ?? NaN);
  const symRow = lookupSymmetry(parseQty(sym) ?? NaN);
  const lengthHint = tr(
    "Gebruik een lengte groter dan 0 t/m 3000 mm.",
    "Use a length above 0 and up to 3000 mm.",
  );
  const lengthError = straightRow ? undefined : lengthHint;

  const copy = useMemo(() => {
    const lines: string[] = [];
    if (classError) lines.push(t.invalidCopy);
    if (sizeError) lines.push(t.invalidSizeCopy);
    if (legError) lines.push(t.invalidLegCopy);
    if (lengthError) lines.push(t.invalidLengthCopy);
    if (validLinearClass && linearRow)
      lines.push(t.copyLinear(size, linearClass, numberFor(locale, fmtIso2768, linearDev)));
    if (validLinearClass && radiusRow)
      lines.push(t.copyRadius(numberFor(locale, fmtIso2768, radiusDev)));
    if (validLinearClass && angularRow)
      lines.push(t.copyAngle(legLength, linearClass, fmtAngle(angularDev ?? 0)));
    if (geoClassError) lines.push(t.invalidGeoCopy);
    if (validGeoClass && straightRow)
      lines.push(
        t.copyForm(
          t.straightness,
          geoLength,
          geoClass,
          numberFor(locale, fmtGeoZone, straightRow[validGeoClass]),
        ),
      );
    if (validGeoClass && flatRow)
      lines.push(
        t.copyForm(
          t.flatness,
          flat,
          geoClass,
          numberFor(locale, fmtGeoZone, flatRow[validGeoClass]),
        ),
      );
    for (const [label, value, row] of [
      [t.flatness, flat, flatRow],
      [t.perpendicularity, perp, perpRow],
      [t.symmetry, sym, symRow],
    ] as const)
      if (value && !row) lines.push(label + " · " + lengthHint);
    if (validGeoClass && perpRow)
      lines.push(t.copyPerp(perp, geoClass, numberFor(locale, fmtGeoZone, perpRow[validGeoClass])));
    if (validGeoClass && symRow)
      lines.push(t.copySym(sym, geoClass, numberFor(locale, fmtGeoZone, symRow[validGeoClass])));
    if (validGeoClass)
      lines.push(t.copyRunout(geoClass, numberFor(locale, fmtGeoZone, RUNOUT[validGeoClass])));
    if (validLinearClass && (linearRow || radiusRow || angularRow))
      lines.push(metaCopyLine(DIMENSIONAL_META, locale));
    if (validGeoClass) lines.push(metaCopyLine(GEOMETRIC_META, locale));
    return lines.join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    validLinearClass,
    classError,
    sizeError,
    legError,
    lengthError,
    validGeoClass,
    geoClassError,
    linearRow,
    radiusRow,
    angularRow,
    straightRow,
    flatRow,
    flat,
    perp,
    sym,
    perpRow,
    symRow,
    geoClass,
    size,
    legLength,
    geoLength,
    linearClass,
    linearDev,
    radiusDev,
    angularDev,
    locale,
  ]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <div role="group" aria-label={tr("Taak", "Task")} className="mt-4 flex flex-wrap gap-2">
          {Object.entries({
            lookup: tr("Toleranties opzoeken", "Look up tolerances"),
            search: tr("Klasse zoeken", "Find a class"),
          }).map(([id, label]) => (
            <button
              type="button"
              key={id}
              aria-pressed={mode === id}
              className="rounded-md border border-border-strong px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:text-accent"
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {searching ? (
          <Note>
            {tr(
              "Alleen lineaire maten uit tabel 1. Vul de maximale afwijking per zijde in. Controleer de overige maten apart voordat je een klasse voor de hele tekening kiest.",
              "Linear dimensions in Table 1 only. Enter the maximum deviation on each side. Check other dimensions separately before choosing a class for the entire drawing.",
            )}
          </Note>
        ) : lookup ? (
          <Note>{t.intro}</Note>
        ) : (
          <p role="alert">{tr("Kies een rekenrichting.", "Select a calculation mode.")}</p>
        )}
        <div
          className={
            searching ? "mt-6 grid gap-4 sm:grid-cols-2" : "mt-6 grid gap-4 sm:grid-cols-3"
          }
        >
          {lookup && (
            <div className="flex flex-col gap-2 text-sm text-muted">
              <label htmlFor="iso2768-linear-class">{t.toleranceClass}</label>
              <SelectInput
                id="iso2768-linear-class"
                value={validLinearClass ?? "invalid"}
                onChange={setLinearClass}
                aria-invalid={Boolean(classError)}
                aria-describedby={classError ? "iso2768-linear-class-error" : undefined}
              >
                {classError && (
                  <option value="invalid" disabled>
                    {t.classError}
                  </option>
                )}
                {LINEAR_CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "nl" ? c.label : c.labelEn}
                  </option>
                ))}
              </SelectInput>
              {classError && (
                <p id="iso2768-linear-class-error" role="alert" className="text-sm text-danger">
                  {classError}
                </p>
              )}
            </div>
          )}
          <ValidatedNumField
            id="iso2768-size"
            label={t.nominalSize}
            value={size}
            onChange={setSize}
            error={searching ? searchSizeError : sizeError}
            validateInitially={normalizedSearch.has("d")}
          />
          {searching ? (
            <ValidatedNumField
              id="iso2768-deviation"
              label={tr("Maximale afwijking (± mm)", "Maximum deviation (± mm)")}
              value={deviation}
              error={deviationError}
              onChange={setDeviation}
              validateInitially={search.has("rev0")}
            />
          ) : (
            lookup && (
              <ValidatedNumField
                id="iso2768-leg"
                label={t.legLength}
                value={legLength}
                onChange={setLegLength}
                error={legError}
                validateInitially={normalizedSearch.has("leg")}
              />
            )
          )}
        </div>
        {searching && (
          <div aria-live="polite" className="mt-4 text-sm tabular-nums">
            {!searchSizeError &&
              !deviationError &&
              (matches.length ? (
                <ul className="grid gap-3">
                  {matches.map(({ id, text }) => (
                    <li
                      key={id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line-strong p-3"
                    >
                      <span>{text}</span>
                      <button
                        type="button"
                        className="rounded-md border border-line-strong px-3 py-2 text-accent"
                        onClick={() => {
                          setLinearClass(id);
                          setMode("lookup");
                        }}
                      >
                        {tr("Bekijk klasse ", "View class ")}
                        {id}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  {tr(
                    "Geen klasse voldoet. Geef de tolerantie individueel aan.",
                    "No class meets this limit. Specify an individual tolerance.",
                  )}
                </p>
              ))}
          </div>
        )}
        {lookup && validLinearClass && (
          <ResultGrid
            items={[
              {
                label: t.linearSize,
                value: linearRow ? `${numberFor(locale, fmtIso2768, linearDev)} mm` : "—",
              },
              {
                label: t.radiusChamfer,
                value: radiusRow ? `${numberFor(locale, fmtIso2768, radiusDev)} mm` : "—",
              },
              { label: t.angularSize, value: angularRow ? fmtAngle(angularDev ?? 0) : "—" },
            ]}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {lookup && copy ? <CopyResult text={copy} /> : null}
          {matches.length > 0 && (
            <CopyResult
              text={[
                tr("Lineaire maat", "Linear size") +
                  " " +
                  size +
                  " mm · " +
                  tr("maximale afwijking", "maximum deviation") +
                  " ±" +
                  deviation +
                  " mm",
                ...matches.map(({ text }) => text),
                metaCopyLine(DIMENSIONAL_META, locale),
              ].join("\n")}
            />
          )}
          <CopyLink />
        </div>
        <SourceMetaBadge meta={DIMENSIONAL_META} />

        <div className="table-scroll mt-8" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thSize}</th>
                <th>f</th>
                <th>m</th>
                <th>c</th>
                <th>v</th>
              </tr>
            </thead>
            <tbody>
              {LINEAR_BANDS.map((b) => (
                <tr
                  key={tr(b.label, b.label.replace(",", "."))}
                  className={b === linearRow ? "is-active" : ""}
                >
                  <th scope="row" className="normal-case">
                    {tr(b.label, b.label.replace(",", "."))}
                  </th>
                  <td>{numberFor(locale, fmtIso2768, b.f)}</td>
                  <td>{numberFor(locale, fmtIso2768, b.m)}</td>
                  <td>{numberFor(locale, fmtIso2768, b.c)}</td>
                  <td>{numberFor(locale, fmtIso2768, b.v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-subtle">
          {lookup
            ? t.table1Note(validLinearClass ?? "—")
            : tr(
                "ISO 2768-1:1989, tabel 1. Lineaire maten (mm).",
                "ISO 2768-1:1989, Table 1. Linear dimensions (mm).",
              )}
        </p>

        {lookup && (
          <>
            <div className="table-scroll mt-6" tabIndex={0}>
              <table className="ref-table">
                <thead>
                  <tr>
                    <th>{t.thRadiusChamfer}</th>
                    <th>f</th>
                    <th>m</th>
                    <th>c</th>
                    <th>v</th>
                  </tr>
                </thead>
                <tbody>
                  {RADIUS_CHAMFER_BANDS.map((b) => (
                    <tr
                      key={tr(b.label, b.label.replace(",", "."))}
                      className={b === radiusRow ? "is-active" : ""}
                    >
                      <th scope="row" className="normal-case">
                        {tr(b.label, b.label.replace(",", "."))}
                      </th>
                      <td>{numberFor(locale, fmtIso2768, b.f)}</td>
                      <td>{numberFor(locale, fmtIso2768, b.m)}</td>
                      <td>{numberFor(locale, fmtIso2768, b.c)}</td>
                      <td>{numberFor(locale, fmtIso2768, b.v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-subtle">{t.table2Note}</p>

            <div className="table-scroll mt-6" tabIndex={0}>
              <table className="ref-table">
                <thead>
                  <tr>
                    <th>{t.thLeg}</th>
                    <th>f</th>
                    <th>m</th>
                    <th>c</th>
                    <th>v</th>
                  </tr>
                </thead>
                <tbody>
                  {ANGULAR_BANDS.map((b) => (
                    <tr
                      key={tr(b.label, b.label.replace(",", "."))}
                      className={b === angularRow ? "is-active" : ""}
                    >
                      <th scope="row" className="normal-case">
                        {tr(b.label, b.label.replace(",", "."))}
                      </th>
                      <td>{fmtAngle(b.f)}</td>
                      <td>{fmtAngle(b.m)}</td>
                      <td>{fmtAngle(b.c)}</td>
                      <td>{fmtAngle(b.v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-subtle">{t.table3Note}</p>
          </>
        )}
      </CalcPanel>
      {lookup ? (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {t.geoHeading}
          </h2>
          <Note>{t.geoIntro}</Note>
          <Note>{t.geoZoneNote}</Note>
          <figure className="mt-4 flex flex-wrap items-center gap-4 rounded-md border border-border p-3 text-sm text-muted">
            <svg viewBox="0 0 202 108" width="202" aria-hidden="true">
              <g fill="none" stroke="currentColor">
                <path d="M42 14H192V74H42Z M42 62H54V74 M42 80V92 M192 80V92 M24 14H36 M24 74H36" />
                <path stroke="var(--color-accent)" strokeWidth="2" d="M30 14V74 M42 86H192" />
              </g>
              <g textAnchor="middle" fill="currentColor" fontSize="14">
                <text x="13" y="49">
                  80
                </text>
                <text x="117" y="103">
                  200
                </text>
              </g>
            </svg>
            <figcaption className="min-w-0 flex-1 basis-52">
              {tr(
                "Voorbeeld 80 × 200 mm. Neem voor vlakheid 200 mm en voor loodrechtheid 80 mm. De lange zijde is de referentie. Vul elke maat afzonderlijk in.",
                "Example 80 × 200 mm. Use 200 mm for flatness and 80 mm for perpendicularity. The long side is the datum. Enter each dimension separately.",
              )}
            </figcaption>
          </figure>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2 text-sm text-muted">
              <label htmlFor="iso2768-geo-class">{t.classLabel}</label>
              <SelectInput
                id="iso2768-geo-class"
                value={validGeoClass ?? "invalid"}
                onChange={setGeoClass}
                aria-invalid={Boolean(geoClassError)}
                aria-describedby={geoClassError ? "iso2768-geo-class-error" : undefined}
              >
                {geoClassError && (
                  <option value="invalid" disabled>
                    {t.geoClassError}
                  </option>
                )}
                {GEO_CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </SelectInput>
              {geoClassError && (
                <p id="iso2768-geo-class-error" role="alert" className="text-sm text-danger">
                  {geoClassError}
                </p>
              )}
            </div>
            <ValidatedNumField
              id="iso2768-geo-length"
              label={t.nominalLength}
              value={geoLength}
              onChange={setGeoLength}
              error={lengthError}
              validateInitially={normalizedSearch.has("gl")}
            />
            <ValidatedNumField
              id="iso2768-flat"
              label={tr("Vlakheid · langste zijde of Ø (mm)", "Flatness · longer side or Ø (mm)")}
              value={flat}
              onChange={setFlat}
              error={flat && !flatRow ? lengthHint : undefined}
              validateInitially={search.has("gf")}
            />
            <ValidatedNumField
              id="iso2768-perp"
              label={tr(
                "Loodrechtheid · kortste zijde (mm)",
                "Perpendicularity · shorter side (mm)",
              )}
              value={perp}
              onChange={setPerp}
              error={perp && !perpRow ? lengthHint : undefined}
              validateInitially={search.has("gp")}
            />
            <ValidatedNumField
              id="iso2768-sym"
              label={tr(
                "Symmetrie · lengte van te toetsen element (mm)",
                "Symmetry · controlled feature length (mm)",
              )}
              value={sym}
              onChange={setSym}
              error={sym && !symRow ? lengthHint : undefined}
              validateInitially={search.has("gs")}
            />
            <p className="self-end text-sm text-muted">
              {tr(
                "Bij symmetrie is het langste element de referentie. Bij gelijke lengte mag je een van beide kiezen.",
                "For symmetry, use the longer feature as datum. At equal lengths either can serve as datum.",
              )}
            </p>
          </div>
          {validGeoClass && (
            <ResultGrid
              items={[
                {
                  label: t.straightness,
                  value: straightRow
                    ? `${numberFor(locale, fmtGeoZone, straightRow[validGeoClass])} mm`
                    : "—",
                },
                {
                  label: t.flatness,
                  value: flatRow
                    ? `${numberFor(locale, fmtGeoZone, flatRow[validGeoClass])} mm`
                    : "—",
                },
                {
                  label: t.perpendicularity,
                  value: perpRow
                    ? `${numberFor(locale, fmtGeoZone, perpRow[validGeoClass])} mm`
                    : "—",
                },
                {
                  label: t.symmetry,
                  value: symRow
                    ? `${numberFor(locale, fmtGeoZone, symRow[validGeoClass])} mm`
                    : "—",
                },
                {
                  label: t.runout,
                  value: `${numberFor(locale, fmtGeoZone, RUNOUT[validGeoClass])} mm`,
                },
              ]}
            />
          )}
          {copy ? (
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
          ) : null}
          <SourceMetaBadge meta={GEOMETRIC_META} />

          <div className="table-scroll mt-6" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thStraightness}</th>
                  <th>H</th>
                  <th>K</th>
                  <th>L</th>
                </tr>
              </thead>
              <tbody>
                {STRAIGHTNESS_FLATNESS_BANDS.map((b) => (
                  <tr
                    key={tr(b.label, b.label.replace(",", "."))}
                    className={b === straightRow || b === flatRow ? "is-active" : ""}
                  >
                    <th scope="row" className="normal-case">
                      {tr(b.label, b.label.replace(",", "."))}
                    </th>
                    <td>{numberFor(locale, fmtGeoZone, b.H)}</td>
                    <td>{numberFor(locale, fmtGeoZone, b.K)}</td>
                    <td>{numberFor(locale, fmtGeoZone, b.L)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-scroll mt-6" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thPerpendicularity}</th>
                  <th>H</th>
                  <th>K</th>
                  <th>L</th>
                </tr>
              </thead>
              <tbody>
                {PERPENDICULARITY_BANDS.map((b) => (
                  <tr
                    key={tr(b.label, b.label.replace(",", "."))}
                    className={b === perpRow ? "is-active" : ""}
                  >
                    <th scope="row" className="normal-case">
                      {tr(b.label, b.label.replace(",", "."))}
                    </th>
                    <td>{numberFor(locale, fmtGeoZone, b.H)}</td>
                    <td>{numberFor(locale, fmtGeoZone, b.K)}</td>
                    <td>{numberFor(locale, fmtGeoZone, b.L)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-scroll mt-6" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thSymmetry}</th>
                  <th>H</th>
                  <th>K</th>
                  <th>L</th>
                </tr>
              </thead>
              <tbody>
                {SYMMETRY_BANDS.map((b) => (
                  <tr
                    key={tr(b.label, b.label.replace(",", "."))}
                    className={b === symRow ? "is-active" : ""}
                  >
                    <th scope="row" className="normal-case">
                      {tr(b.label, b.label.replace(",", "."))}
                    </th>
                    <td>{numberFor(locale, fmtGeoZone, b.H)}</td>
                    <td>{numberFor(locale, fmtGeoZone, b.K)}</td>
                    <td>{numberFor(locale, fmtGeoZone, b.L)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-subtle">{t.geometryTablesNote}</p>

          <SourceBadge>{t.sourceBadge}</SourceBadge>
        </section>
      ) : (
        <SourceMetaBadge meta={GEOMETRIC_META} />
      )}
    </>
  );
}
