import { numberFor } from "@/lib/i18n/number";
import { parseQty } from "@/lib/toolkit/units";
import { SEEGER, SEEGER_CHECKED } from "@/lib/toolkit/seeger";
import { CirclipSection, SchemaPanel } from "@/components/toolkit/schema";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  CIRCLIP_KINDS,
  computeGroove,
  checkGroove,
  fmtCirclip,
  nearestStandardSizes,
  type CirclipKind,
} from "@/lib/calculators/circlip";
import { useLocale } from "@/lib/i18n/locale-context";
import { readStoredDiameter, storeDiameter } from "@/lib/tools";
import {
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

const SEEGER_META: EngineeringSourceMeta = {
  basisType: "catalogue",
  reference: "Rotor Clip DSH (DIN 471) / DHO (DIN 472)",
  status: "vendor-current",
  checkedDate: SEEGER_CHECKED,
  validityRange: { nl: "Ø 3-100 mm, vaste nominale maten", en: "Ø 3-100 mm, fixed nominal sizes" },
  assumptions: {
    nl: "Verificatie geldt per ringtype en maat (zie bron en controledatum hieronder). Breedte is de cataloguswaarde W zonder afgeleide tolerantieklasse; diepte is nominaal. Controleer de toelaatbare axiale belasting, groefspanning en randafstand afzonderlijk.",
    en: "Verification is specific to ring type and size (see source and review date below). Width is catalogue value W without an inferred tolerance class; depth is nominal. Check axial retention capacity, groove stress and edge distance separately.",
  },
};

const T = {
  nl: {
    heading: "Seegerringgroef bij Ø",
    intro:
      "Kies een asring (DSH, DIN 471) of een boringring (DHO, DIN 472). De tabel bevat 50 asmaten en 45 boringmaten van Rotor Clip. Controleer altijd de tekening van het gekozen onderdeel.",
    type: "Type",
    diameterShaft: "As-Ø (mm)",
    diameterBore: "Boring-Ø (mm)",
    fillDiameter: "Vul een diameter in hele mm in.",
    invalidDiameter: "Vul een geldige diameter in hele mm in.",
    fillPositive: "Vul een diameter groter dan 0 in.",
    noRing: (d: number, lower: number | null, upper: number | null) => {
      const near = [lower, upper].filter((v): v is number => v != null);
      const hint =
        near.length > 0
          ? ` Dichtstbijzijnde standaardmaten: ${near.map((v) => `Ø${v}`).join(" en ")} mm.`
          : "";
      return `Geen standaard seegerring voor Ø${d} mm in deze tabel (bereik 3–100 mm, niet elke maat).${hint}`;
    },
    grooveDiameter: "Groefdiameter",
    grooveWidth: "Groefbreedte",
    edge: "Minimale randafstand Y",
    grooveDepth: "Groefdiepte (nominale referentie)",
    widthLimit:
      "W is de minimumbreedte. Er is geen bovengrens bekend. Controleer de toegestane axiale speling en de fabrikanttekening vóór montage.",
    verified: "Geverifieerd t.o.v. fabrikant-datasheet.",
    notVerified:
      "Niet geverifieerd — controleer tegen DIN 471/472 of de fabrikantcatalogus vóór productie.",
    estimateTitle: "Catalogustabel",
    thDiameter: "Ø (mm)",
    sourceBadge:
      "Geverifieerde geometrie: Rotor Clip-productpagina per ringtype en maat. Controleer breedtetolerantie, randafstand, afrondingen, materiaal en belasting met de fabrikant vóór productie.",
    copyKind: { as: "As", boring: "Boring" },
  },
  en: {
    heading: "Circlip groove at Ø",
    intro:
      "Select a shaft ring (DSH, DIN 471) or a housing ring (DHO, DIN 472). The table covers 50 shaft sizes and 45 bore sizes from Rotor Clip. Always check the drawing for the selected part.",
    type: "Type",
    diameterShaft: "Shaft Ø (mm)",
    diameterBore: "Bore Ø (mm)",
    fillDiameter: "Enter a diameter in whole mm.",
    invalidDiameter: "Enter a valid diameter in whole mm.",
    fillPositive: "Enter a diameter greater than 0.",
    noRing: (d: number, lower: number | null, upper: number | null) => {
      const near = [lower, upper].filter((v): v is number => v != null);
      const hint =
        near.length > 0
          ? ` Nearest standard sizes: ${near.map((v) => `Ø${v}`).join(" and ")} mm.`
          : "";
      return `No standard circlip for Ø${d} mm in this table (range 3-100 mm, not every size).${hint}`;
    },
    grooveDiameter: "Groove diameter",
    grooveWidth: "Groove width",
    edge: "Minimum edge margin Y",
    grooveDepth: "Groove depth (nominal reference)",
    widthLimit:
      "W is the minimum width. No upper limit is known. Check allowable axial play and the manufacturer’s drawing before assembly.",
    verified: "Verified against a manufacturer datasheet.",
    notVerified:
      "Not verified — confirm against DIN 471/472 or the manufacturer catalog before production.",
    estimateTitle: "Catalogue table",
    thDiameter: "Ø (mm)",
    sourceBadge:
      "Verified geometry: Rotor Clip product page per ring type and size. Confirm width tolerance, edge distance, radii, material and loading with the manufacturer before production.",
    copyKind: { as: "Shaft", boring: "Bore" },
  },
};

function diameterText(locale: "nl" | "en", r: NonNullable<ReturnType<typeof computeGroove>>) {
  return r.source
    ? `${numberFor(locale, fmtCirclip, r.source.diameterMin, 3)}–${numberFor(locale, fmtCirclip, r.source.diameterMax, 3)}`
    : numberFor(locale, fmtCirclip, r.grooveDiameter);
}

function widthText(locale: "nl" | "en", r: NonNullable<ReturnType<typeof computeGroove>>) {
  return `${r.source?.widthMinimumSource ? "≥" : ""}${numberFor(locale, fmtCirclip, r.grooveWidth)}`;
}

export function SeegerGroovesCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [kind, setKind] = useState<CirclipKind>((search.get("kind") as CirclipKind) ?? "as");
  const [diameter, setDiameter] = useState(
    () => search.get("d") ?? readStoredDiameter({ min: 3, max: 100 }),
  );

  const tr = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [mode, setMode] = useState(search.get("mode") ?? (search.has("rev0") ? "find" : "design"));
  const [raw, setRaw] = useState(search.get("dg") ?? search.get("rev0") ?? "");
  const [width, setWidth] = useState(search.get("w") ?? "");
  const [active, setActive] = useState<"d1" | "d2" | "b">();
  const find = mode === "find";
  const design = mode === "design";
  const validMode = design || find || mode === "check";

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.delete("rev0");
    if (design) next.delete("mode");
    else next.set("mode", mode);
    if (raw) next.set("dg", raw);
    else next.delete("dg");
    if (width) next.set("w", width);
    else next.delete("w");
    next.set("kind", kind);
    next.set("d", diameter);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, diameter, mode, raw, width]);

  function onDia(v: string) {
    setDiameter(v);
    const next = parseWholeMm(v);
    if (next.status === "ok") storeDiameter(String(next.mm));
  }

  const validKind = CIRCLIP_KINDS.some((k) => k.id === kind);
  const kindError =
    locale === "nl"
      ? "Kies as of boring uit de lijst om de seegerringgroef op te zoeken."
      : "Choose shaft or bore from the list to look up the circlip groove.";
  const parsed = parseWholeMm(diameter);
  const d = parsed.status === "ok" ? parsed.mm : Number.NaN;
  const result = validKind && Number.isFinite(d) ? computeGroove(kind, d) : null;
  const standard = CIRCLIP_KINDS.find((k) => k.id === kind)?.standard ?? "";
  const nearest = validKind && Number.isFinite(d) && !result ? nearestStandardSizes(kind, d) : null;

  const diameterError =
    parsed.status === "empty"
      ? diameter.trim() === ""
        ? t.fillDiameter
        : t.invalidDiameter
      : d <= 0
        ? t.fillPositive
        : validKind && !result
          ? t.noRing(d, nearest?.lower ?? null, nearest?.upper ?? null)
          : undefined;

  const dg = parseQty(raw) ?? NaN;
  const w = find && !width.trim() ? undefined : (parseQty(width) ?? NaN);
  const validDg = dg > 0;
  const validW = w === undefined || w > 0;
  const matches =
    validMode && !design && validKind && validDg && validW
      ? checkGroove(kind, dg, w, find ? undefined : d)
      : [];
  const diagram = design ? result : matches.length === 1 ? matches[0].groove : null;
  const covered = validKind
    ? SEEGER.filter(({ d1 }) => computeGroove(kind, d1)?.source)
        .map((r) => r.d1)
        .join(", ")
    : "";
  const measureLabel = tr("Gemeten groefdiameter Dg (mm)", "Measured groove diameter Dg (mm)");
  const widthLabel = tr("Gemeten groefbreedte W (mm)", "Measured groove width W (mm)");
  const measureHint = tr(
    "Meet op de bodem van de groef. Bij een as van Ø20 mm is Dg bijvoorbeeld 18,87–19,00 mm.",
    "Measure at the groove root. For a Ø20 mm shaft, Dg is 18.87–19.00 mm.",
  );
  const boreHint = tr(
    "Meet op de bodem van de groef. Bij een boring van Ø20 mm is Dg bijvoorbeeld 21,00–21,13 mm.",
    "Measure at the groove root. For a Ø20 mm bore, Dg is 21.00–21.13 mm.",
  );
  const measurementError = tr(
    "Vul een positieve maat in mm in.",
    "Enter a positive dimension in mm.",
  );
  const measuredText =
    tr("Gemeten", "Measured") +
    " Dg = " +
    raw +
    " mm" +
    (w === undefined ? "" : ", W = " + width + " mm");

  const copy = useMemo(() => {
    if (!result) return "";
    const status = result.verified ? t.verified : t.notVerified;
    return [
      `${t.copyKind[kind]} Ø${d} mm (${standard}) — ${status}`,
      `${t.grooveDiameter} Ø${diameterText(locale, result)} mm`,
      `${t.grooveWidth} ${widthText(locale, result)} mm (W)`,
      `${t.grooveDepth} ${numberFor(locale, fmtCirclip, result.grooveDepth)} mm`,
      ...(result.source
        ? [`${t.edge} ${numberFor(locale, fmtCirclip, result.source.edgeMarginMin)} mm`]
        : []),
      result.source
        ? `Rotor Clip ${result.source.part} | ${result.source.url} | ${result.source.checkedDate}`
        : t.notVerified,
      ...(result.source?.widthMinimumSource
        ? [
            t.widthLimit,
            `${result.source.widthMinimumSource.url} | p. ${result.source.widthMinimumSource.page} | ${result.source.widthMinimumSource.checkedDate}`,
          ]
        : []),
      metaCopyLine(SEEGER_META, locale),
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, kind, d, standard, locale]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={tr("Taak", "Task")}>
          {Object.entries({
            design: tr("Groef dimensioneren", "Size groove"),
            find: tr("Seegerring bepalen", "Identify circlip"),
            check: tr("Groef controleren", "Check groove"),
          }).map(([id, label]) => (
            <button
              type="button"
              className="rounded-md border border-border-strong px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:text-accent"
              key={id}
              aria-pressed={mode === id}
              onClick={() => {
                setActive(undefined);
                setMode(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <Note>
          {design
            ? t.intro
            : validMode
              ? kind === "as"
                ? measureHint
                : boreHint
              : tr("Kies een taak.", "Select a task.")}
        </Note>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label={t.type}>
            <SelectInput
              id="circlip-kind"
              value={validKind ? kind : ""}
              onChange={(v) => setKind(v as CirclipKind)}
              aria-invalid={!validKind || undefined}
              aria-describedby={!validKind ? "circlip-kind-error" : undefined}
            >
              {!validKind && (
                <option value="" disabled>
                  {locale === "nl" ? "Kies een type" : "Choose a type"}
                </option>
              )}
              {CIRCLIP_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {locale === "nl" ? k.label : k.labelEn} ({k.standard})
                </option>
              ))}
            </SelectInput>
          </Field>
          {!find && (
            <div onFocus={() => setActive("d1")}>
              <Field
                label={
                  !validKind ? "Diameter (mm)" : kind === "as" ? t.diameterShaft : t.diameterBore
                }
              >
                <WholeMmInput
                  id="circlip-diameter"
                  value={diameter}
                  onChange={onDia}
                  aria-invalid={Boolean(diameterError)}
                  aria-describedby={diameterError ? "circlip-diameter-error" : undefined}
                />
              </Field>
            </div>
          )}
          {validMode &&
            !design &&
            [
              [measureLabel, raw, setRaw, "d2", validDg],
              [
                widthLabel + (find ? tr(" (optioneel)", " (optional)") : ""),
                width,
                setWidth,
                "b",
                validW,
              ],
            ].map((item) => {
              const [label, value, update, dim, valid] = item as [
                string,
                string,
                (v: string) => void,
                "d2" | "b",
                boolean,
              ];
              return (
                <div key={dim}>
                  <Field label={label}>
                    <input
                      id={"circlip-" + dim}
                      inputMode="decimal"
                      className="h-12 w-full rounded-md border border-border-strong bg-bg px-3 font-mono text-base text-ink focus:border-accent"
                      value={value}
                      onFocus={() => setActive(dim)}
                      onChange={(e) => update(e.target.value)}
                      aria-invalid={!valid}
                      aria-describedby={!valid ? "error-" + dim : undefined}
                    />
                  </Field>
                  {!valid && (
                    <p id={"error-" + dim} className="text-sm text-danger">
                      {measurementError}
                    </p>
                  )}
                </div>
              );
            })}
        </div>

        {!find && diameterError && (
          <p id="circlip-diameter-error" className="mt-5 text-sm text-danger" role="alert">
            {diameterError}
          </p>
        )}
        {!validKind ? (
          <p id="circlip-kind-error" className="mt-5 text-sm text-muted" role="status">
            {kindError}
          </p>
        ) : !design ? (
          validMode && (
            <>
              <Note>
                {tr("Gecontroleerde nominale maten", "Verified nominal sizes")} ({standard}) ·{" "}
                {covered} mm
              </Note>
              <div aria-live="polite">
                {validDg && validW && (find || !diameterError) && !matches.length && (
                  <Note>
                    {find
                      ? tr(
                          "Geen kandidaat binnen de gecontroleerde maten. Gebruik voor de nominale diameter ‘Groef dimensioneren’.",
                          "No candidate among verified sizes. For a nominal diameter, choose ‘Size groove’.",
                        )
                      : tr(
                          "Geen gecontroleerde grensmaten voor deze nominale maat. Raadpleeg de fabrikant.",
                          "No verified limits for this nominal size. Consult the manufacturer.",
                        )}
                  </Note>
                )}
                {matches.map(({ d1, groove, source, diameterOK, tooNarrow }) => {
                  const title =
                    (find ? tr("Mogelijke ring", "Candidate") : tr("Referentie", "Reference")) +
                    " · " +
                    source.part +
                    " · " +
                    t.copyKind[kind] +
                    " Ø" +
                    d1 +
                    " mm (" +
                    standard +
                    ")";
                  const diameterReport =
                    (diameterOK
                      ? tr("Binnen bereik", "Within range")
                      : tr("Buiten bereik", "Outside range")) +
                    " · " +
                    diameterText(locale, groove) +
                    " mm";
                  const widthReport =
                    (w === undefined
                      ? tr("Niet gemeten", "Not measured")
                      : tooNarrow
                        ? tr("Te smal", "Too narrow")
                        : source.widthMinimumSource
                          ? tr("Alleen minimum getoetst", "Only the minimum checked")
                          : tr("Geen tolerantie bekend", "Tolerance unknown")) +
                    " · " +
                    widthText(locale, groove) +
                    " mm";
                  const limit = source.widthMinimumSource
                    ? t.widthLimit
                    : tr(
                        "W is een referentiemaat. De breedte is niet getoetst.",
                        "W is a reference value. Width has not been checked.",
                      );
                  return (
                    <div key={source.part} className="mt-4">
                      <a className="font-semibold underline" href={source.url}>
                        {title}
                      </a>
                      <ResultGrid
                        items={[
                          { label: t.grooveDiameter, value: diameterReport },
                          { label: t.grooveWidth, value: widthReport },
                        ]}
                      />
                      <Note>
                        {limit}{" "}
                        <a className="underline" href={source.widthMinimumSource.url}>
                          Rotor Clip {source.part.split("-")[0]} · p.{" "}
                          {source.widthMinimumSource.page}
                        </a>
                      </Note>
                      <CopyResult
                        text={[
                          title,
                          measuredText,
                          "Dg: " + diameterReport,
                          "W: " + widthReport,
                          limit,
                          source.url,
                          source.checkedDate,
                          `${source.widthMinimumSource.url} | p. ${source.widthMinimumSource.page}`,
                          metaCopyLine(SEEGER_META, locale),
                        ].join("\n")}
                      />
                    </div>
                  );
                })}
              </div>
              <CopyLink />
            </>
          )
        ) : result ? (
          <>
            <p
              className={`mt-5 text-sm font-medium ${result.verified ? "text-ink" : "text-danger"}`}
              role="status"
            >
              {result.verified ? t.verified : t.notVerified}
            </p>
            <ResultGrid
              items={[
                {
                  label: t.grooveDiameter,
                  value: `Ø${diameterText(locale, result)} mm`,
                },
                {
                  label: t.grooveWidth,
                  value: `${widthText(locale, result)} mm (W)`,
                },
                {
                  label: t.grooveDepth,
                  value: `${numberFor(locale, fmtCirclip, result.grooveDepth)} mm`,
                },
                ...(result.source
                  ? [
                      {
                        label: t.edge,
                        value: `${numberFor(locale, fmtCirclip, result.source.edgeMarginMin)} mm`,
                      },
                    ]
                  : []),
              ]}
            />
            {result.source && (
              <p className="mt-3 text-sm text-muted">
                <a href={result.source.url} className="underline">
                  Rotor Clip {result.source.part}
                </a>{" "}
                · {locale === "nl" ? "Gecontroleerd" : "Reviewed"}: {result.source.checkedDate}
              </p>
            )}
            {result.source?.widthMinimumSource && (
              <p className="mt-3 text-sm text-muted">
                {t.widthLimit}{" "}
                <a className="underline" href={result.source.widthMinimumSource.url}>
                  Rotor Clip {result.source.part.split("-")[0]} · p.{" "}
                  {result.source.widthMinimumSource.page}
                </a>
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
          </>
        ) : null}
        <SourceMetaBadge meta={SEEGER_META} />
      </CalcPanel>
      {validKind && (
        <SchemaPanel
          caption={
            locale === "en"
              ? "Technical diagram · dimensions in mm · schematic, not to scale"
              : "Technisch schema · maten in mm · schematisch, niet op schaal"
          }
        >
          <CirclipSection
            kind={kind}
            activeDimension={active}
            d1={diagram ? (design ? d : matches[0].d1) : undefined}
            d2={diagram?.grooveDiameter}
            b={diagram?.grooveWidth}
            t={diagram?.grooveDepth}
            diameterLimits={diagram?.source ? diameterText(locale, diagram) : undefined}
            widthMinimum={Boolean(diagram?.source?.widthMinimumSource)}
          />
        </SchemaPanel>
      )}

      {validKind && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {t.estimateTitle}
          </h2>
          <div className="table-scroll mt-4" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thDiameter}</th>
                  <th>{t.grooveDiameter}</th>
                  <th>{t.grooveWidth}</th>
                  <th>{t.grooveDepth}</th>
                  <th>{locale === "nl" ? "Status" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {SEEGER.map(({ d1: dia }) => {
                  const r = computeGroove(kind, dia);
                  if (!r) return null;
                  return (
                    <tr
                      key={dia}
                      className={dia === (find ? matches[0]?.d1 : d) ? "is-active" : ""}
                    >
                      <th scope="row" className="normal-case">
                        {dia}
                      </th>
                      <td>{r ? `Ø${diameterText(locale, r)}` : "—"}</td>
                      <td>{r ? `${widthText(locale, r)} W` : "—"}</td>
                      <td>{r ? numberFor(locale, fmtCirclip, r.grooveDepth) : "—"}</td>
                      <td>
                        {r ? (
                          r.source ? (
                            <a className="underline" href={r.source.url}>
                              {r.source.part} · {r.source.checkedDate}
                            </a>
                          ) : locale === "nl" ? (
                            "niet geverifieerd"
                          ) : (
                            "not verified"
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <SourceBadge>{t.sourceBadge}</SourceBadge>
        </section>
      )}
    </>
  );
}
