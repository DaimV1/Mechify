import { numberFor } from "@/lib/i18n/number";
import { SolveFor } from "@/components/calculators/solve-for";
import { BucklingModes, SchemaPanel } from "@/components/toolkit/schema";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  columnCapacity,
  copyLine,
  END_CONDITIONS,
  fmtDotComma,
  fmtN,
  kDesignFor,
  lambdaLimit,
  MATERIALS_E,
  SECTION_KINDS,
  sectionProps,
  type EndConditionId,
  type SectionKind,
} from "@/lib/calculators/knik";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  NumInput,
  parseNum,
  ResultGrid,
  SelectInput,
  SourceLink,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

const BUCKLING_META: EngineeringSourceMeta = {
  basisType: "physics",
  reference: "Euler critical load F_cr = pi^2 * E * I / L_eff^2",
  status: "current",
  checkedDate: "2026-09-17",
  assumptions: {
    nl: "Ideale Euler-theorie geldt alleen boven de slankheidsgrens λ_grens (zie de bovengrens-notitie eronder) — geen initiële kromming, restspanning of partiële veiligheidsfactoren. Geen vervanging van EN 1993-1-1 bij kritieke constructies.",
    en: "Ideal Euler theory only valid above the slenderness limit lambda_lim (see the screening-upper-bound note below it) — no initial curvature, residual stress or partial safety factors. Not a substitute for EN 1993-1-1 on critical structures.",
  },
};

const T = {
  nl: {
    heading: "Euler-knik van een staaf",
    intro:
      "Kritieke knikkracht F_cr = π² E I / L_eff². Rechthoek en koker rekenen met I_min (de zwakke as) — die knikt eerst.",
    lengthLabel: "Lengte L (mm)",
    endConditionLabel: "Inklemming",
    endConditionError: "Kies een inklemming uit de lijst om de kniklast te berekenen.",
    endConditionPlaceholder: "Kies een inklemming",
    sectionLabel: "Doorsnede",
    materialLabel: "Materiaal",
    materialError: "Kies een materiaal uit de lijst om de kniklast te berekenen.",
    materialPlaceholder: "Kies een materiaal",
    diameterD: "Diameter D (mm)",
    outerD: "Buitendiameter D (mm)",
    innerD: "Binnendiameter d (mm)",
    widthB: "Breedte b (mm)",
    heightH: "Hoogte h (mm)",
    sideA: "Zijde a (mm)",
    wallT: "Wanddikte t (mm)",
    positive: "Vul een geldig getal groter dan 0 in.",
    innerError: "Vul een binnendiameter in van 0 of groter en kleiner dan buitendiameter D.",
    wallError: "Vul een wanddikte groter dan 0 en kleiner dan de helft van zowel b als h in.",
    optionalAxial: "Optioneel: axiale last",
    axialForce: "Axiale last F (N)",
    axialNote: "Ingevuld: S = F_cr / F wordt getoond. Leeg: alleen F_cr en σ_cr.",
    fillValidDims: "Vul geldige afmetingen in voor de gekozen doorsnede.",
    fillLength: "Vul een lengte groter dan 0 in.",
    resultI: "I",
    resultA: "A",
    resultI2: "i",
    resultLeff: "L_eff",
    resultLambda: "λ",
    resultFcrBuckle: "F_cr (plooilast, bovengrens)",
    resultFcrEuler: "F_cr (Euler)",
    resultSigmaCr: "σ_cr",
    resultS: "S",
    resultSScreening: "S (bovengrens, geen kolomcontrole)",
    unsafeNote: "F ≥ F_cr — bij deze last knikt de staaf volgens Euler. S < 1.",
    additionalCheckNote:
      "Aanvullende kolomcontrole vereist: dit is geen goedgekeurde ontwerpcapaciteit, alleen een bovengrens.",
    lowLambdaNote: (
      lambda: string,
      limit: string,
      material: string,
      squash: string,
      euler: string,
    ) => (
      <>
        λ = {lambda} ligt onder λ_grens = {limit} voor {material} (π√(E/Rp0,2)). Euler geldt hier
        niet: de staaf plooit/vloeit voordat hij knikt. F_cr hierboven is daarom de plooilast
        A·Rp0,2 = {squash} N — een bovengrens die deze tool kan berekenen uit A en Rp0,2, GEEN
        geverifieerde kolomcapaciteit. Dat is fors lager dan de (hier niet geldige) Euler-last (
        {euler} N), maar zegt niets over initiële kromming, restspanning, excentrische belasting of
        lokaal plooien van dunwandige profielen. Voer voor deze staaf een aanvullende
        kolomberekening uit (Tetmajer, Johnson-parabool of een nationale ontwerpnorm) in plaats van
        dit getal als eindresultaat te gebruiken.
      </>
    ),
    casesTitle: "Knikgevallen (Euler)",
    casesNote:
      "k is de theoretische waarde; k (ontwerp) is de gangbare, conservatievere ontwerpwaarde (AISC/Shigley) — volledig starre inklemming bestaat niet in de praktijk.",
    thEndCondition: "Inklemming",
    thKDesign: "k (ontwerp)",
    thLeff: "L_eff",
    sourceEuler: "Engineering ToolBox — Euler column formula",
    modulusTitle: "E-modulus (indicatief)",
    modulusNote:
      "Richtwaarden. Aluminium is expliciet 6082-T6 (harde temper); zacht/gegloeid aluminium vloeit al bij 30-100 N/mm², wat λ_grens flink verlaagt. Voor een specifieke legering of kwaliteit: materiaalcertificaat of norm nalopen.",
    thMaterial: "Materiaal",
    thE: "E (N/mm²)",
    sourceModulus: "Engineering ToolBox — Young's modulus of elasticity",
  },
  en: {
    heading: "Euler buckling of a column",
    intro:
      "Critical buckling load F_cr = π² E I / L_eff². Rectangle and box section use I_min (the weak axis) — that buckles first.",
    lengthLabel: "Length L (mm)",
    endConditionLabel: "End condition",
    endConditionError: "Choose an end condition from the list to calculate the buckling load.",
    endConditionPlaceholder: "Choose an end condition",
    sectionLabel: "Cross-section",
    materialLabel: "Material",
    materialError: "Choose a material from the list to calculate the buckling load.",
    materialPlaceholder: "Choose a material",
    diameterD: "Diameter D (mm)",
    outerD: "Outer diameter D (mm)",
    innerD: "Inner diameter d (mm)",
    widthB: "Width b (mm)",
    heightH: "Height h (mm)",
    sideA: "Side a (mm)",
    wallT: "Wall thickness t (mm)",
    positive: "Enter a valid number greater than 0.",
    innerError: "Enter an inner diameter of 0 or greater and smaller than outer diameter D.",
    wallError: "Enter a wall thickness greater than 0 and smaller than half of both b and h.",
    optionalAxial: "Optional: axial load",
    axialForce: "Axial load F (N)",
    axialNote: "If filled in: S = F_cr / F is shown. Empty: only F_cr and σ_cr.",
    fillValidDims: "Enter valid dimensions for the selected cross-section.",
    fillLength: "Enter a length greater than 0.",
    resultI: "I",
    resultA: "A",
    resultI2: "i",
    resultLeff: "L_eff",
    resultLambda: "λ",
    resultFcrBuckle: "F_cr (squash load, upper bound)",
    resultFcrEuler: "F_cr (Euler)",
    resultSigmaCr: "σ_cr",
    resultS: "S",
    resultSScreening: "S (upper bound, not a column check)",
    unsafeNote: "F ≥ F_cr — at this load the bar buckles per Euler. S < 1.",
    additionalCheckNote:
      "Additional column assessment required: this is not an approved design capacity, only an upper bound.",
    lowLambdaNote: (
      lambda: string,
      limit: string,
      material: string,
      squash: string,
      euler: string,
    ) => (
      <>
        λ = {lambda} is below λ_limit = {limit} for {material} (π√(E/Rp0.2)). Euler doesn't apply
        here: the bar squashes/yields before it buckles. F_cr above is therefore the squash load
        A·Rp0.2 = {squash} N — an upper bound this tool can compute from A and Rp0.2, NOT a verified
        column design resistance. It's far lower than the (here invalid) Euler load ({euler} N), but
        it says nothing about initial curvature, residual stress, eccentric loading or local
        buckling of thin-walled sections. Run an additional column check for this bar (Tetmajer, the
        Johnson parabola, or a national design standard) instead of treating this number as a final
        answer.
      </>
    ),
    casesTitle: "Buckling cases (Euler)",
    casesNote:
      "k is the theoretical value; k (design) is the common, more conservative design value (AISC/Shigley) — fully rigid clamping doesn't exist in practice.",
    thEndCondition: "End condition",
    thKDesign: "k (design)",
    thLeff: "L_eff",
    sourceEuler: "Engineering ToolBox — Euler column formula",
    modulusTitle: "Young's modulus (indicative)",
    modulusNote:
      "Indicative values. Aluminium is explicitly 6082-T6 (a hard temper); soft/annealed aluminium already yields at 30-100 N/mm², which lowers λ_limit considerably. For a specific alloy or grade: check the material certificate or standard.",
    thMaterial: "Material",
    thE: "E (N/mm²)",
    sourceModulus: "Engineering ToolBox — Young's modulus of elasticity",
  },
};

export function BucklingCalc() {
  return (
    <SolveFor tool="buckling">
      <Forward />
    </SolveFor>
  );
}

function Forward() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [sectionKind, setSectionKind] = useState<SectionKind>(
    (search.get("section") as SectionKind) ?? "rond",
  );
  const [D, setD] = useState(search.get("D") ?? "20");
  const [dIn, setDIn] = useState(search.get("dIn") ?? "14");
  const [b, setB] = useState(search.get("b") ?? "40");
  const [h, setH] = useState(search.get("h") ?? "10");
  const [a, setA] = useState(search.get("a") ?? "10");
  const [t2, setT2] = useState(search.get("t") ?? "3");
  const [L, setL] = useState(search.get("L") ?? "1000");
  const [endCondition, setEndCondition] = useState(search.get("end") ?? "hh");
  const [materialId, setMaterialId] = useState(search.get("material") ?? "rvs");
  const [F, setF] = useState(search.get("F") ?? "");

  useEffect(() => {
    const next = new URLSearchParams(search);
    const set = (k: string, v: string) => (v ? next.set(k, v) : next.delete(k));
    next.set("section", sectionKind);
    next.set("D", D);
    next.set("dIn", dIn);
    next.set("b", b);
    next.set("h", h);
    next.set("a", a);
    next.set("t", t2);
    next.set("L", L);
    next.set("end", endCondition);
    next.set("material", materialId);
    set("F", F);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionKind, D, dIn, b, h, a, t2, L, endCondition, materialId, F]);

  const dims = useMemo(() => {
    switch (sectionKind) {
      case "rond":
        return { D: parseNum(D) ?? undefined };
      case "buis":
        return { D: parseNum(D) ?? undefined, d: parseNum(dIn) ?? undefined };
      case "rechthoek":
        return { b: parseNum(b) ?? undefined, h: parseNum(h) ?? undefined };
      case "vierkant":
        return { a: parseNum(a) ?? undefined };
      case "koker":
        return {
          b: parseNum(b) ?? undefined,
          h: parseNum(h) ?? undefined,
          t: parseNum(t2) ?? undefined,
        };
    }
  }, [sectionKind, D, dIn, b, h, a, t2]);

  const section = useMemo(() => sectionProps(sectionKind, dims), [sectionKind, dims]);
  const Lraw = parseNum(L);
  const Fraw = parseNum(F);
  const validEnd = END_CONDITIONS.some((c) => c.id === endCondition);
  const validEndCondition = validEnd ? (endCondition as EndConditionId) : null;
  const k = validEndCondition == null ? null : kDesignFor(validEndCondition);
  const validMaterial = MATERIALS_E.some((m) => m.id === materialId);
  const material = MATERIALS_E.find((m) => m.id === materialId) ?? null;
  const E = material?.E ?? null;
  const rp02 = material?.Rp02 ?? null;
  const endLabel = END_CONDITIONS.find((c) => c.id === endCondition);
  const label = (x: { label: string; labelEn: string }) => (locale === "nl" ? x.label : x.labelEn);

  const numericErrors: Record<string, string> = {};
  const positive = (id: string, raw: string) => {
    const value = parseNum(raw);
    if (value == null || value <= 0) numericErrors[id] = t.positive;
  };
  positive("knik-length", L);
  if (sectionKind === "rond" || sectionKind === "buis") positive("knik-D", D);
  if (sectionKind === "buis") {
    const inner = parseNum(dIn);
    const outer = parseNum(D);
    if (inner == null || inner < 0 || (outer != null && inner >= outer)) {
      numericErrors["knik-d"] = t.innerError;
    }
  }
  if (sectionKind === "rechthoek" || sectionKind === "koker") {
    const prefix = sectionKind === "koker" ? "knik-koker" : "knik";
    positive(`${prefix}-b`, b);
    positive(`${prefix}-h`, h);
  }
  if (sectionKind === "vierkant") positive("knik-a", a);
  if (sectionKind === "koker") {
    const wall = parseNum(t2);
    const width = parseNum(b);
    const height = parseNum(h);
    if (
      wall == null ||
      wall <= 0 ||
      (width != null && 2 * wall >= width) ||
      (height != null && 2 * wall >= height)
    ) {
      numericErrors["knik-koker-t"] = t.wallError;
    }
  }
  const numericFieldProps = (id: string) => ({
    "aria-invalid": numericErrors[id] ? true : undefined,
    "aria-describedby": numericErrors[id] ? `${id}-error` : undefined,
  });

  const result =
    section && Lraw != null && k != null && E != null && rp02 != null
      ? columnCapacity({
          L: Lraw,
          k,
          E,
          I: section.I,
          A: section.A,
          F: Fraw,
          rp02,
        })
      : null;

  const copy = useMemo(
    () =>
      result && endLabel
        ? [copyLine(result, label(endLabel)), metaCopyLine(BUCKLING_META, locale)].join("\n")
        : "",
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [result, endLabel, locale],
  );

  const lambdaWarn = E != null && rp02 != null ? lambdaLimit(E, rp02) : null;
  const lowLambda = result != null && lambdaWarn != null && result.lambda < lambdaWarn;
  const unsafe = result?.safety != null && result.safety < 1;

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <Note>{t.intro}</Note>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label={t.lengthLabel}>
            <NumInput
              {...numericFieldProps("knik-length")}
              id="knik-length"
              value={L}
              onChange={setL}
            />
          </Field>
          <Field label={t.endConditionLabel}>
            <SelectInput
              id="knik-end"
              value={validEnd ? endCondition : ""}
              aria-invalid={!validEnd || undefined}
              aria-describedby={!validEnd ? "knik-end-error" : undefined}
              onChange={setEndCondition}
            >
              {!validEnd && (
                <option value="" disabled>
                  {t.endConditionPlaceholder}
                </option>
              )}
              {END_CONDITIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {label(c)} (k={numberFor(locale, fmtDotComma, c.kDesign, 3).replace(/,?0+$/, "")})
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.sectionLabel}>
            <SelectInput value={sectionKind} onChange={(v) => setSectionKind(v as SectionKind)}>
              {SECTION_KINDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {label(s)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.materialLabel}>
            <SelectInput
              id="knik-material"
              value={validMaterial ? materialId : ""}
              aria-invalid={!validMaterial || undefined}
              aria-describedby={!validMaterial ? "knik-material-error" : undefined}
              onChange={setMaterialId}
            >
              {!validMaterial && (
                <option value="" disabled>
                  {t.materialPlaceholder}
                </option>
              )}
              {MATERIALS_E.map((m) => (
                <option key={m.id} value={m.id}>
                  {label(m)}
                </option>
              ))}
            </SelectInput>
          </Field>

          {sectionKind === "rond" ? (
            <Field label={t.diameterD}>
              <NumInput {...numericFieldProps("knik-D")} id="knik-D" value={D} onChange={setD} />
            </Field>
          ) : null}
          {sectionKind === "buis" ? (
            <>
              <Field label={t.outerD}>
                <NumInput {...numericFieldProps("knik-D")} id="knik-D" value={D} onChange={setD} />
              </Field>
              <Field label={t.innerD}>
                <NumInput
                  {...numericFieldProps("knik-d")}
                  id="knik-d"
                  value={dIn}
                  onChange={setDIn}
                />
              </Field>
            </>
          ) : null}
          {sectionKind === "rechthoek" ? (
            <>
              <Field label={t.widthB}>
                <NumInput {...numericFieldProps("knik-b")} id="knik-b" value={b} onChange={setB} />
              </Field>
              <Field label={t.heightH}>
                <NumInput {...numericFieldProps("knik-h")} id="knik-h" value={h} onChange={setH} />
              </Field>
            </>
          ) : null}
          {sectionKind === "vierkant" ? (
            <Field label={t.sideA}>
              <NumInput {...numericFieldProps("knik-a")} id="knik-a" value={a} onChange={setA} />
            </Field>
          ) : null}
          {sectionKind === "koker" ? (
            <>
              <Field label={t.widthB}>
                <NumInput
                  {...numericFieldProps("knik-koker-b")}
                  id="knik-koker-b"
                  value={b}
                  onChange={setB}
                />
              </Field>
              <Field label={t.heightH}>
                <NumInput
                  {...numericFieldProps("knik-koker-h")}
                  id="knik-koker-h"
                  value={h}
                  onChange={setH}
                />
              </Field>
              <Field label={t.wallT}>
                <NumInput
                  {...numericFieldProps("knik-koker-t")}
                  id="knik-koker-t"
                  value={t2}
                  onChange={setT2}
                />
              </Field>
            </>
          ) : null}
        </div>

        {Object.entries(numericErrors).map(([id, message]) => (
          <p key={id} id={`${id}-error`} className="mt-5 text-sm text-muted" role="status">
            {message}
          </p>
        ))}
        {!validEnd && (
          <p id="knik-end-error" className="mt-5 text-sm text-muted" role="status">
            {t.endConditionError}
          </p>
        )}
        {!validMaterial && (
          <p id="knik-material-error" className="mt-5 text-sm text-muted" role="status">
            {t.materialError}
          </p>
        )}

        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-ink">
            {t.optionalAxial}
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label={t.axialForce}>
              <NumInput id="knik-force" value={F} onChange={setF} />
            </Field>
          </div>
          <Note>{t.axialNote}</Note>
        </details>

        {!validEnd || !validMaterial || Object.keys(numericErrors).length > 0 ? null : section ? (
          result ? (
            <>
              <p className="mt-5 text-sm text-muted">
                {endLabel ? label(endLabel) : ""} · {material ? label(material) : ""} · E ={" "}
                {E != null ? numberFor(locale, fmtN, E) : ""} N/mm²
              </p>
              <ResultGrid
                items={
                  [
                    { label: t.resultI, value: `${numberFor(locale, fmtN, result.I)} mm⁴` },
                    { label: t.resultA, value: `${numberFor(locale, fmtN, result.A)} mm²` },
                    {
                      label: t.resultI2,
                      value: `${numberFor(locale, fmtDotComma, result.i, 1)} mm`,
                    },
                    { label: t.resultLeff, value: `${numberFor(locale, fmtN, result.Leff)} mm` },
                    {
                      label: t.resultLambda,
                      value: numberFor(locale, fmtDotComma, result.lambda, 1),
                    },
                    {
                      label: result.governing === "plooien" ? t.resultFcrBuckle : t.resultFcrEuler,
                      value: `${numberFor(locale, fmtN, result.Fcr)} N`,
                    },
                    {
                      label: t.resultSigmaCr,
                      value: `${numberFor(locale, fmtDotComma, result.sigmaCr, 1)} N/mm²`,
                    },
                    result.safety != null
                      ? {
                          label: result.verifiedCapacity ? t.resultS : t.resultSScreening,
                          value: numberFor(locale, fmtDotComma, result.safety, 2),
                        }
                      : null,
                  ].filter(Boolean) as { label: string; value: string }[]
                }
              />
              {!result.verifiedCapacity ? (
                <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                  {t.additionalCheckNote}
                </p>
              ) : null}
              {unsafe ? (
                <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                  {t.unsafeNote}
                </p>
              ) : lowLambda && lambdaWarn != null && material && E != null ? (
                <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                  {t.lowLambdaNote(
                    numberFor(locale, fmtDotComma, result.lambda, 1),
                    numberFor(locale, fmtDotComma, lambdaWarn, 0),
                    label(material),
                    numberFor(locale, fmtN, result.squashLoad),
                    numberFor(locale, fmtN, (Math.PI ** 2 * E * result.I) / result.Leff ** 2),
                  )}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <CopyResult text={copy} />
                <CopyLink />
              </div>
            </>
          ) : (
            <p className="mt-5 text-sm text-muted" role="status">
              {t.fillLength}
            </p>
          )
        ) : (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.fillValidDims}
          </p>
        )}
        <SourceMetaBadge meta={BUCKLING_META} />
      </CalcPanel>
      <SchemaPanel
        caption={
          locale === "en"
            ? "Technical diagram · dimensions in mm · schematic, not to scale"
            : "Technisch schema · maten in mm · schematisch, niet op schaal"
        }
      >
        {validEndCondition ? (
          <BucklingModes active={validEndCondition} />
        ) : (
          <Note>{t.endConditionError}</Note>
        )}
      </SchemaPanel>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.casesTitle}
        </h2>
        <Note>{t.casesNote}</Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thEndCondition}</th>
                <th>k</th>
                <th>{t.thKDesign}</th>
                <th>{t.thLeff}</th>
              </tr>
            </thead>
            <tbody>
              {END_CONDITIONS.map((c) => (
                <tr key={c.id} className={c.id === endCondition ? "is-active" : ""}>
                  <th scope="row">{label(c)}</th>
                  <td>{numberFor(locale, fmtDotComma, c.k, 3).replace(/,?0+$/, "")}</td>
                  <td>{numberFor(locale, fmtDotComma, c.kDesign, 2).replace(/,?0+$/, "")}</td>
                  <td>k · L</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.engineeringtoolbox.com/euler-column-formula-d_1813.html">
          {t.sourceEuler}
        </SourceLink>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.modulusTitle}
        </h2>
        <Note>{t.modulusNote}</Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thMaterial}</th>
                <th>{t.thE}</th>
              </tr>
            </thead>
            <tbody>
              {MATERIALS_E.map((m) => (
                <tr key={m.id} className={m.id === materialId ? "is-active" : ""}>
                  <th scope="row">{label(m)}</th>
                  <td>{numberFor(locale, fmtN, m.E)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.engineeringtoolbox.com/young-modulus-d_417.html">
          {t.sourceModulus}
        </SourceLink>
      </section>
    </>
  );
}
