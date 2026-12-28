import { numberFor } from "@/lib/i18n/number";
import { SolveFor } from "@/components/calculators/solve-for";
import { BeamDeflection, SchemaPanel } from "@/components/toolkit/schema";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  BEAM_TYPES,
  bendingStress,
  computeBeam,
  DEFLECTION_GUIDELINES,
  fmtBeamNum,
  LOAD_KINDS,
  type BeamType,
  type LoadKind,
} from "@/lib/calculators/beam";
import {
  extremeFiber,
  MATERIALS_E,
  SECTION_KINDS,
  sectionProps,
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

const BEAM_META: EngineeringSourceMeta = {
  basisType: "physics",
  reference: "Euler-Bernoulli beam theory, one point load or one full-span UDL (Roark)",
  status: "current",
  checkedDate: "2026-09-17",
  assumptions: {
    nl: "Lineair-elastisch, kleine doorbuigingen. Eén enkele last per berekening — óf één puntlast óf één gelijkmatig verdeelde last over de volledige overspanning — geen combinaties of meerdere afzonderlijke lasten (superpositie). Oplegreacties zijn inbegrepen. Geen vervanging van een sterkteberekening volgens EN 1993-1-1 bij kritieke constructies.",
    en: "Linear-elastic, small deflections. One single load per calculation — either one point load or one full-span uniformly distributed load — no combinations or multiple separate loads (superposition). Support reactions are included. Not a substitute for a strength calculation per EN 1993-1-1 on critical structures.",
  },
};

// The profile selector accepts positive decimal inputs without exponent notation.
function profileInput(value: number | null) {
  return value != null && value >= 1e-9 && value <= 1e12
    ? value.toLocaleString("en-GB", { useGrouping: false, maximumSignificantDigits: 17 })
    : null;
}

const T = {
  nl: {
    heading: "Doorbuiging onder puntlast of verdeelde last",
    intro:
      "Euler-Bernoulli balktheorie: één puntlast of één gelijkmatig verdeelde last over de hele overspanning. Bij puntlast is a de afstand tot de linkeroplegging (vrij opgelegd) of tot de inklemming (uitkraging).",
    loadKind: "Soort last",
    loadKindPlaceholder: "Kies een soort last",
    loadKindError: "Kies een soort last uit de lijst om de doorbuiging te berekenen.",
    beamType: "Balktype",
    beamTypePlaceholder: "Kies een balktype",
    beamTypeError: "Kies een balktype uit de lijst om de doorbuiging te berekenen.",
    section: "Doorsnede",
    axis: "Buigas",
    axisPlaceholder: "Kies een buigas",
    axisError: "Kies een buigas uit de lijst om de doorbuiging te berekenen.",
    axisWeak: "Zwakke as (I_min)",
    axisStrong: "Sterke as (I_max)",
    axisNote:
      "Een balk buigt om de as die je daadwerkelijk oplegt — meestal de sterke as (bijv. een rechtop staande plaat). De zwakke as is het conservatieve/knik-gedrag. Kies de as die overeenkomt met de werkelijke oriëntatie.",
    span: "Overspanning / lengte L (mm)",
    loadPosition: "Positie last a (mm)",
    pointLoad: "Puntlast F (N)",
    udlLoad: "Verdeelde last w (N/mm)",
    material: "Materiaal",
    materialPlaceholder: "Kies een materiaal",
    materialError: "Kies een materiaal uit de lijst om de doorbuiging te berekenen.",
    diameterD: "Diameter D (mm)",
    outerD: "Buitendiameter D (mm)",
    innerD: "Binnendiameter d (mm)",
    widthB: "Breedte b (mm)",
    heightH: "Hoogte h (mm)",
    sideA: "Zijde a (mm)",
    wallT: "Wanddikte t (mm)",
    allowable: "Toelaatbare doorbuiging (mm, optioneel)",
    positive: "Vul een geldig getal groter dan 0 in.",
    nonnegative: "Vul een geldig getal van 0 of groter in.",
    innerError: "Vul een binnendiameter in van 0 of groter en kleiner dan buitendiameter D.",
    wallError: "Vul een wanddikte groter dan 0 en kleiner dan de helft van zowel b als h in.",
    positionError:
      "Vul een lastpositie in: 0 < a < L voor vrij opgelegd, 0 < a ≤ L voor uitkraging.",
    fillDims: "Vul geldige afmetingen in voor de gekozen doorsnede.",
    fillSpan:
      "Vul een overspanning L en een lastpositie a in (0 < a < L voor vrij opgelegd, 0 < a ≤ L voor uitkraging).",
    fillSpanUDL: "Vul een overspanning L groter dan 0 in.",
    deflectionAtLoad: "Doorbuiging onder de last δ(a)",
    deflectionMax: "Maximale doorbuiging δ_max",
    xMax: "Positie x (δ_max)",
    moment: "Moment M_max",
    sigmaMax: "σ_max",
    momentOfInertia: "Traagheidsmoment I",
    ratio: "L / δ_max",
    reactionA: "Oplegreactie A",
    reactionB: "Oplegreactie B",
    reactionFixed: "Reactie bij inklemming",
    reactionFree: "Reactie bij vrij uiteinde",
    sameNote:
      "Deze last staat op de plaats van de maximale doorbuiging (gecentreerd bij vrij opgelegd, of op de tip bij uitkraging), dus δ(a) en δ_max vallen hier samen.",
    overYieldNote: (sigma: string, rp02: string, material: string) =>
      `σ_max = ${sigma} N/mm² ≥ Rp0,2 ≈ ${rp02} N/mm² (${material}, richtwaarde) — op of boven de indicatieve vloeigrens. De lineair-elastische doorbuiging valt buiten het geldige modelbereik. De getoonde waarden zijn elastische schattingen, geen geldige doorbuigingstoets. De toets aan de toelaatbare doorbuiging is niet uitgevoerd.`,
    allowableFailNote: (max: string, allow: string) =>
      `δ_max = ${max} mm overschrijdt de opgegeven toelaatbare doorbuiging van ${allow} mm.`,
    allowablePassNote: (max: string, allow: string) =>
      `δ_max = ${max} mm blijft binnen de opgegeven toelaatbare doorbuiging van ${allow} mm.`,
    guidelinesTitle: "Richtwaarden toelaatbare doorbuiging",
    guidelinesNote:
      "Generieke vuistregels — controleer de toepasselijke norm voor de specifieke toepassing. Vul hierboven desgewenst een eigen, projectspecifieke toelaatbare doorbuiging in.",
    chainToBuckling: "Controleer deze doorsnede/materiaal op knik →",
    chainToProfiles: "Vergelijk profielen voor deze middenlast →",
    profileNote:
      "De profielkeuze neemt de overspanning (mm), middenlast (N), E-modulus (N/mm²) en eventuele doorbuigingsgrens (mm) over. Controleer de profielreeks en vul een ontbrekende grens in.",
    thRatio: "Verhouding",
    thUse: "Typische toepassing",
    source: "Engineering ToolBox — Beam deflection and stress",
    diagramFillPrompt: "Vul geldige balkgegevens in om het schema te tonen.",
    diagramUnavailableUDL:
      "Schematisch diagram is alleen beschikbaar voor een puntlast; de resultaten hierboven gelden wel voor de verdeelde last.",
  },
  en: {
    heading: "Deflection under point load or distributed load",
    intro:
      "Euler-Bernoulli beam theory: one point load or one full-span uniformly distributed load. For a point load, a is the distance to the left support (simply supported) or to the fixed end (cantilever).",
    loadKind: "Load type",
    loadKindPlaceholder: "Choose a load type",
    loadKindError: "Choose a load type from the list to calculate deflection.",
    beamType: "Beam type",
    beamTypePlaceholder: "Choose a beam type",
    beamTypeError: "Choose a beam type from the list to calculate deflection.",
    section: "Cross-section",
    axis: "Bending axis",
    axisPlaceholder: "Choose a bending axis",
    axisError: "Choose a bending axis from the list to calculate deflection.",
    axisWeak: "Weak axis (I_min)",
    axisStrong: "Strong axis (I_max)",
    axisNote:
      "A beam bends about the axis it's actually loaded on — usually the strong axis (e.g. a plate standing on edge). The weak axis is the conservative/buckling-style behavior. Pick the axis that matches the real orientation.",
    span: "Span / length L (mm)",
    loadPosition: "Load position a (mm)",
    pointLoad: "Point load F (N)",
    udlLoad: "Distributed load w (N/mm)",
    material: "Material",
    materialPlaceholder: "Choose a material",
    materialError: "Choose a material from the list to calculate deflection.",
    diameterD: "Diameter D (mm)",
    outerD: "Outer diameter D (mm)",
    innerD: "Inner diameter d (mm)",
    widthB: "Width b (mm)",
    heightH: "Height h (mm)",
    sideA: "Side a (mm)",
    wallT: "Wall thickness t (mm)",
    allowable: "Allowable deflection (mm, optional)",
    positive: "Enter a valid number greater than 0.",
    nonnegative: "Enter a valid number of 0 or greater.",
    innerError: "Enter an inner diameter of 0 or greater and smaller than outer diameter D.",
    wallError: "Enter a wall thickness greater than 0 and smaller than half of both b and h.",
    positionError:
      "Enter a load position: 0 < a < L for simply supported, 0 < a ≤ L for cantilever.",
    fillDims: "Enter valid dimensions for the selected cross-section.",
    fillSpan:
      "Enter a span L and a load position a (0 < a < L for simply supported, 0 < a ≤ L for cantilever).",
    fillSpanUDL: "Enter a span L greater than 0.",
    deflectionAtLoad: "Deflection at the load δ(a)",
    deflectionMax: "Maximum deflection δ_max",
    xMax: "Position x (δ_max)",
    moment: "Moment M_max",
    sigmaMax: "σ_max",
    momentOfInertia: "Moment of inertia I",
    ratio: "L / δ_max",
    reactionA: "Support reaction A",
    reactionB: "Support reaction B",
    reactionFixed: "Reaction at the fixed support",
    reactionFree: "Reaction at the free end",
    sameNote:
      "This load sits at the location of maximum deflection (centred for simply supported, or at the tip for a cantilever), so δ(a) and δ_max coincide here.",
    overYieldNote: (sigma: string, rp02: string, material: string) =>
      `σ_max = ${sigma} N/mm² ≥ Rp0.2 ≈ ${rp02} N/mm² (${material}, indicative) — at or above the indicative yield limit. Linear-elastic deflection is outside this model’s valid range. Displayed values are elastic screening estimates, not a verified deflection check. The allowable-deflection comparison is not evaluated.`,
    allowableFailNote: (max: string, allow: string) =>
      `δ_max = ${max} mm exceeds the specified allowable deflection of ${allow} mm.`,
    allowablePassNote: (max: string, allow: string) =>
      `δ_max = ${max} mm stays within the specified allowable deflection of ${allow} mm.`,
    guidelinesTitle: "Allowable deflection guidelines",
    guidelinesNote:
      "Generic rules of thumb — check the applicable standard for the specific application. Enter your own project-specific allowable deflection above if you have one.",
    chainToBuckling: "Check this section/material for buckling →",
    chainToProfiles: "Compare sections for this midspan load →",
    profileNote:
      "The profile selector uses your span (mm), midspan load (N), Young’s modulus (N/mm²) and any deflection limit (mm) you entered. Check the profile family and enter a limit if missing.",
    thRatio: "Ratio",
    thUse: "Typical use",
    source: "Engineering ToolBox — Beam deflection and stress",
    diagramFillPrompt: "Enter valid beam data to show the diagram.",
    diagramUnavailableUDL:
      "The schematic diagram is only available for a point load; the results above are still valid for the distributed load.",
  },
};

export function BeamDeflectionCalc() {
  return (
    <SolveFor tool="beam">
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
  const [beamType, setBeamType] = useState<BeamType>(
    (search.get("type") as BeamType) ?? "opgelegd",
  );
  const [loadKind, setLoadKind] = useState<LoadKind>(
    (search.get("loadKind") as LoadKind) ?? "puntlast",
  );
  const [sectionKind, setSectionKind] = useState<SectionKind>(
    (search.get("section") as SectionKind) ?? "rechthoek",
  );
  const [D, setD] = useState(search.get("D") ?? "20");
  const [dIn, setDIn] = useState(search.get("dIn") ?? "14");
  const [b, setB] = useState(search.get("b") ?? "40");
  const [h, setH] = useState(search.get("h") ?? "10");
  const [a, setA] = useState(search.get("a") ?? "10");
  const [t2, setT2] = useState(search.get("t") ?? "3");
  const [L, setL] = useState(search.get("L") ?? "1000");
  const [posA, setPosA] = useState(search.get("posA") ?? "500");
  const [force, setForce] = useState(search.get("f") ?? "500");
  const [udl, setUdl] = useState(search.get("w") ?? "1");
  const [materialId, setMaterialId] = useState(search.get("material") ?? "staal");
  const [axis, setAxis] = useState<"weak" | "strong">(
    (search.get("axis") as "weak" | "strong") ?? "strong",
  );
  const [allowable, setAllowable] = useState(search.get("allow") ?? "");

  useEffect(() => {
    const next = new URLSearchParams(search);
    const set = (k: string, v: string) => (v ? next.set(k, v) : next.delete(k));
    next.set("type", beamType);
    next.set("loadKind", loadKind);
    next.set("section", sectionKind);
    next.set("D", D);
    next.set("dIn", dIn);
    next.set("b", b);
    next.set("h", h);
    next.set("a", a);
    next.set("t", t2);
    next.set("L", L);
    next.set("posA", posA);
    next.set("f", force);
    next.set("w", udl);
    next.set("material", materialId);
    next.set("axis", axis);
    set("allow", allowable);
    if (next.toString() === search.toString()) return;
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    beamType,
    loadKind,
    sectionKind,
    D,
    dIn,
    b,
    h,
    a,
    t2,
    L,
    posA,
    force,
    udl,
    materialId,
    axis,
    allowable,
  ]);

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

  const axisApplies = sectionKind === "rechthoek" || sectionKind === "koker";
  const section = useMemo(
    () => sectionProps(sectionKind, dims, axisApplies ? axis : "weak"),
    [sectionKind, dims, axisApplies, axis],
  );
  const c = useMemo(
    () => extremeFiber(sectionKind, dims, axisApplies ? axis : "weak"),
    [sectionKind, dims, axisApplies, axis],
  );
  const Lraw = parseNum(L);
  const posARaw = parseNum(posA);
  const Fraw = parseNum(force);
  const udlRaw = parseNum(udl);
  const allowableRaw = parseNum(allowable);
  const validBeamType = BEAM_TYPES.some((type) => type.id === beamType);
  const selectedBeamType = validBeamType ? beamType : null;
  const validLoadKind = LOAD_KINDS.some((kind) => kind.id === loadKind);
  const validMaterial = MATERIALS_E.some((item) => item.id === materialId);
  const validAxis = axis === "weak" || axis === "strong";
  const axisSelectionValid = !axisApplies || validAxis;
  const material = MATERIALS_E.find((item) => item.id === materialId) ?? null;
  const E = material?.E ?? null;
  const rp02 = material?.Rp02 ?? null;
  const label = (x: { label: string; labelEn: string }) => (locale === "nl" ? x.label : x.labelEn);
  const isUDL = validLoadKind && loadKind === "verdeeld";

  // Validate only the fields used by the current section and load model.
  const numericErrors: Record<string, string> = {};
  const positive = (id: string, raw: string) => {
    const value = parseNum(raw);
    if (value == null || value <= 0) numericErrors[id] = t.positive;
  };
  positive("beam-L", L);
  if (sectionKind === "rond" || sectionKind === "buis") positive("beam-D", D);
  if (sectionKind === "buis") {
    const inner = parseNum(dIn);
    const outer = parseNum(D);
    if (inner == null || inner < 0 || (outer != null && inner >= outer)) {
      numericErrors["beam-d"] = t.innerError;
    }
  }
  if (sectionKind === "rechthoek" || sectionKind === "koker") {
    const prefix = sectionKind === "koker" ? "beam-koker" : "beam";
    positive(`${prefix}-b`, b);
    positive(`${prefix}-h`, h);
  }
  if (sectionKind === "vierkant") positive("beam-side", a);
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
      numericErrors["beam-koker-t"] = t.wallError;
    }
  }
  if (validLoadKind) {
    if (isUDL) {
      if (udlRaw == null || udlRaw < 0) numericErrors["beam-udl"] = t.nonnegative;
    } else {
      if (Fraw == null || Fraw < 0) numericErrors["beam-force"] = t.nonnegative;
      if (
        posARaw == null ||
        posARaw <= 0 ||
        (Lraw != null &&
          validBeamType &&
          (beamType === "opgelegd" ? posARaw >= Lraw : posARaw > Lraw))
      ) {
        numericErrors["beam-a"] = t.positionError;
      }
    }
  }
  const numericFieldProps = (id: string) => ({
    "aria-invalid": numericErrors[id] ? true : undefined,
    "aria-describedby": numericErrors[id] ? `${id}-error` : undefined,
  });

  const result =
    selectedBeamType != null &&
    validLoadKind &&
    validMaterial &&
    axisSelectionValid &&
    E != null &&
    section &&
    Lraw != null &&
    (isUDL ? udlRaw != null : posARaw != null && Fraw != null)
      ? isUDL
        ? computeBeam({
            kind: "verdeeld",
            type: selectedBeamType,
            w: udlRaw!,
            L: Lraw,
            E,
            I: section.I,
          })
        : computeBeam({
            type: selectedBeamType,
            F: Fraw!,
            L: Lraw,
            a: posARaw!,
            E,
            I: section.I,
          })
      : null;

  const sigma = result && c != null ? bendingStress(result.momentMax, c, section!.I) : null;
  const overYield = sigma != null && rp02 != null && sigma >= rp02;
  const sameLocation =
    result != null && !isUDL && Math.abs(result.deflectionAtLoad - result.deflectionMax) < 1e-9;
  const ratio = result && result.deflectionMax > 0 && Lraw ? Lraw / result.deflectionMax : null;
  const highDeflection = ratio !== null && ratio <= 100;
  const modelNote =
    locale === "nl"
      ? "Alleen kleine vervormingen. Controleer knik en stabiliteit afzonderlijk."
      : "Small deflections only. Check buckling and stability separately.";
  const deflectionNote = highDeflection
    ? locale === "nl"
      ? "δ_max/L ≥ 1%. Voorzichtige signaleringsgrens van Mechify, geen normgrens. Controleer geometrische niet-lineariteit vóór beoordeling."
      : "δ_max/L ≥ 1%. Conservative Mechify screening threshold, not a code limit. Check geometric nonlinearity before assessment."
    : modelNote;
  const allowableOk =
    result != null && !overYield && !highDeflection && allowableRaw != null && allowableRaw > 0
      ? result.deflectionMax <= allowableRaw
      : null;
  const span = profileInput(Lraw);
  const load = profileInput(Fraw);
  const limit = allowable.trim() ? profileInput(allowableRaw) : "";
  const profileQuery =
    beamType === "opgelegd" &&
    loadKind === "puntlast" &&
    Lraw != null &&
    posARaw === Lraw / 2 &&
    result &&
    Object.values(result).every(Number.isFinite) &&
    Number.isFinite(section?.I) &&
    Number.isFinite(sigma) &&
    span &&
    load &&
    E != null &&
    limit != null
      ? new URLSearchParams({ solve: "section", span, load, e: String(E), limit })
      : null;
  const reactionALabel = isUDL || beamType === "opgelegd" ? t.reactionA : t.reactionFixed;
  const reactionBLabel = isUDL || beamType === "opgelegd" ? t.reactionB : t.reactionFree;

  const copy = useMemo(() => {
    if (!result || !material || rp02 == null) return "";
    const beamLabel = BEAM_TYPES.find((bt) => bt.id === beamType);
    const beamLabelText = beamLabel ? label(beamLabel) : "";
    const loadText = isUDL ? `w=${udl} N/mm` : `a=${posA} mm, F=${force} N`;
    return [
      overYield
        ? t.overYieldNote(
            numberFor(locale, fmtBeamNum, sigma ?? 0, 1),
            numberFor(locale, fmtBeamNum, rp02, 0),
            label(material),
          )
        : "",
      `${beamLabelText}, L=${L} mm, ${loadText}, ${label(material)}, ${axisApplies && validAxis ? (axis === "strong" ? t.axisStrong : t.axisWeak) : ""}`,
      isUDL ? "" : `δ(a) = ${numberFor(locale, fmtBeamNum, result.deflectionAtLoad, 3)} mm`,
      `δ_max = ${numberFor(locale, fmtBeamNum, result.deflectionMax, 3)} mm ${locale === "en" ? "at" : "bij"} x=${numberFor(locale, fmtBeamNum, result.xMax, 0)} mm`,
      `M_max = ${numberFor(locale, fmtBeamNum, result.momentMax, 0)} N·mm`,
      `${reactionALabel} = ${numberFor(locale, fmtBeamNum, result.reactionA, 0)} N, ${reactionBLabel} = ${numberFor(locale, fmtBeamNum, result.reactionB, 0)} N`,
      sigma != null ? `σ_max = ${numberFor(locale, fmtBeamNum, sigma, 1)} N/mm²` : "",
      deflectionNote,
      ratio != null ? `L/δ_max ≈ ${numberFor(locale, fmtBeamNum, ratio, 0)}` : "",
      allowableOk != null
        ? allowableOk
          ? t.allowablePassNote(numberFor(locale, fmtBeamNum, result.deflectionMax, 3), allowable)
          : t.allowableFailNote(numberFor(locale, fmtBeamNum, result.deflectionMax, 3), allowable)
        : "",
      metaCopyLine(BEAM_META, locale),
    ]
      .filter(Boolean)
      .join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    result,
    beamType,
    isUDL,
    L,
    posA,
    force,
    udl,
    material,
    ratio,
    deflectionNote,
    sigma,
    overYield,
    rp02,
    allowableOk,
    allowable,
    reactionALabel,
    reactionBLabel,
    axis,
    axisApplies,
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
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label={t.loadKind}>
            <SelectInput
              id="beam-load-kind"
              value={validLoadKind ? loadKind : ""}
              onChange={(v) => setLoadKind(v as LoadKind)}
              aria-invalid={!validLoadKind || undefined}
              aria-describedby={!validLoadKind ? "beam-load-kind-error" : undefined}
            >
              {!validLoadKind && (
                <option value="" disabled>
                  {t.loadKindPlaceholder}
                </option>
              )}
              {LOAD_KINDS.map((lk) => (
                <option key={lk.id} value={lk.id}>
                  {label(lk)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.beamType}>
            <SelectInput
              id="beam-type"
              value={validBeamType ? beamType : ""}
              onChange={(v) => setBeamType(v as BeamType)}
              aria-invalid={!validBeamType || undefined}
              aria-describedby={!validBeamType ? "beam-type-error" : undefined}
            >
              {!validBeamType && (
                <option value="" disabled>
                  {t.beamTypePlaceholder}
                </option>
              )}
              {BEAM_TYPES.map((bt) => (
                <option key={bt.id} value={bt.id}>
                  {label(bt)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.section}>
            <SelectInput value={sectionKind} onChange={(v) => setSectionKind(v as SectionKind)}>
              {SECTION_KINDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {label(s)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.span}>
            <NumInput {...numericFieldProps("beam-L")} id="beam-L" value={L} onChange={setL} />
          </Field>
          {isUDL ? (
            <Field label={t.udlLoad}>
              <NumInput
                {...numericFieldProps("beam-udl")}
                id="beam-udl"
                value={udl}
                onChange={setUdl}
              />
            </Field>
          ) : (
            <>
              <Field label={t.loadPosition}>
                <NumInput
                  {...numericFieldProps("beam-a")}
                  id="beam-a"
                  value={posA}
                  onChange={setPosA}
                />
              </Field>
              <Field label={t.pointLoad}>
                <NumInput
                  {...numericFieldProps("beam-force")}
                  id="beam-force"
                  value={force}
                  onChange={setForce}
                />
              </Field>
            </>
          )}
          <Field label={t.material}>
            <SelectInput
              id="beam-material"
              value={validMaterial ? materialId : ""}
              onChange={setMaterialId}
              aria-invalid={!validMaterial || undefined}
              aria-describedby={!validMaterial ? "beam-material-error" : undefined}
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
          {axisApplies ? (
            <Field label={t.axis}>
              <SelectInput
                id="beam-axis"
                value={validAxis ? axis : ""}
                onChange={(v) => setAxis(v as "weak" | "strong")}
                aria-invalid={!validAxis || undefined}
                aria-describedby={!validAxis ? "beam-axis-error" : undefined}
              >
                {!validAxis && (
                  <option value="" disabled>
                    {t.axisPlaceholder}
                  </option>
                )}
                <option value="strong">{t.axisStrong}</option>
                <option value="weak">{t.axisWeak}</option>
              </SelectInput>
            </Field>
          ) : null}
          <Field label={t.allowable}>
            <NumInput id="beam-allowable" value={allowable} onChange={setAllowable} />
          </Field>

          {sectionKind === "rond" ? (
            <Field label={t.diameterD}>
              <NumInput {...numericFieldProps("beam-D")} id="beam-D" value={D} onChange={setD} />
            </Field>
          ) : null}
          {sectionKind === "buis" ? (
            <>
              <Field label={t.outerD}>
                <NumInput {...numericFieldProps("beam-D")} id="beam-D" value={D} onChange={setD} />
              </Field>
              <Field label={t.innerD}>
                <NumInput
                  {...numericFieldProps("beam-d")}
                  id="beam-d"
                  value={dIn}
                  onChange={setDIn}
                />
              </Field>
            </>
          ) : null}
          {sectionKind === "rechthoek" ? (
            <>
              <Field label={t.widthB}>
                <NumInput {...numericFieldProps("beam-b")} id="beam-b" value={b} onChange={setB} />
              </Field>
              <Field label={t.heightH}>
                <NumInput {...numericFieldProps("beam-h")} id="beam-h" value={h} onChange={setH} />
              </Field>
            </>
          ) : null}
          {sectionKind === "vierkant" ? (
            <Field label={t.sideA}>
              <NumInput
                {...numericFieldProps("beam-side")}
                id="beam-side"
                value={a}
                onChange={setA}
              />
            </Field>
          ) : null}
          {sectionKind === "koker" ? (
            <>
              <Field label={t.widthB}>
                <NumInput
                  {...numericFieldProps("beam-koker-b")}
                  id="beam-koker-b"
                  value={b}
                  onChange={setB}
                />
              </Field>
              <Field label={t.heightH}>
                <NumInput
                  {...numericFieldProps("beam-koker-h")}
                  id="beam-koker-h"
                  value={h}
                  onChange={setH}
                />
              </Field>
              <Field label={t.wallT}>
                <NumInput
                  {...numericFieldProps("beam-koker-t")}
                  id="beam-koker-t"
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
        {!validLoadKind && (
          <p id="beam-load-kind-error" className="mt-5 text-sm text-muted" role="status">
            {t.loadKindError}
          </p>
        )}
        {!validBeamType && (
          <p id="beam-type-error" className="mt-5 text-sm text-muted" role="status">
            {t.beamTypeError}
          </p>
        )}
        {!validMaterial && (
          <p id="beam-material-error" className="mt-5 text-sm text-muted" role="status">
            {t.materialError}
          </p>
        )}
        {axisApplies && !validAxis && (
          <p id="beam-axis-error" className="mt-5 text-sm text-muted" role="status">
            {t.axisError}
          </p>
        )}
        {axisApplies ? <p className="mt-2 text-xs text-subtle">{t.axisNote}</p> : null}

        {!validLoadKind ||
        !validBeamType ||
        !validMaterial ||
        !axisSelectionValid ||
        Object.keys(numericErrors).length > 0 ? null : !section ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.fillDims}
          </p>
        ) : !result ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {isUDL ? t.fillSpanUDL : t.fillSpan}
          </p>
        ) : (
          <>
            <ResultGrid
              items={
                [
                  isUDL
                    ? null
                    : {
                        label: t.deflectionAtLoad,
                        value: `${numberFor(locale, fmtBeamNum, result.deflectionAtLoad, 3)} mm`,
                      },
                  {
                    label: t.deflectionMax,
                    value: `${numberFor(locale, fmtBeamNum, result.deflectionMax, 3)} mm`,
                  },
                  { label: t.xMax, value: `${numberFor(locale, fmtBeamNum, result.xMax, 0)} mm` },
                  {
                    label: t.moment,
                    value: `${numberFor(locale, fmtBeamNum, result.momentMax, 0)} N·mm`,
                  },
                  {
                    label: reactionALabel,
                    value: `${numberFor(locale, fmtBeamNum, result.reactionA, 0)} N`,
                  },
                  {
                    label: reactionBLabel,
                    value: `${numberFor(locale, fmtBeamNum, result.reactionB, 0)} N`,
                  },
                  sigma != null
                    ? {
                        label: t.sigmaMax,
                        value: `${numberFor(locale, fmtBeamNum, sigma, 1)} N/mm²`,
                      }
                    : null,
                  {
                    label: t.momentOfInertia,
                    value: `${numberFor(locale, fmtBeamNum, section.I, 0)} mm⁴`,
                  },
                  ratio != null
                    ? { label: t.ratio, value: `≈ ${numberFor(locale, fmtBeamNum, ratio, 0)}` }
                    : null,
                ].filter(Boolean) as { label: string; value: string }[]
              }
            />
            <p
              className={highDeflection ? "mt-3 text-sm text-amber-300" : "mt-3 text-sm text-muted"}
            >
              {deflectionNote}
            </p>
            {sameLocation ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {t.sameNote}
              </p>
            ) : null}
            {overYield ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {t.overYieldNote(
                  numberFor(locale, fmtBeamNum, sigma ?? 0, 1),
                  numberFor(locale, fmtBeamNum, rp02 ?? 0, 0),
                  material ? label(material) : "",
                )}
              </p>
            ) : null}
            {allowableOk != null ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {allowableOk
                  ? t.allowablePassNote(
                      numberFor(locale, fmtBeamNum, result.deflectionMax, 3),
                      allowable,
                    )
                  : t.allowableFailNote(
                      numberFor(locale, fmtBeamNum, result.deflectionMax, 3),
                      allowable,
                    )}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
            {profileQuery && (
              <div className="mt-3 text-sm">
                <Link
                  to={`/calculators/profile-selector?${profileQuery}`}
                  className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4"
                >
                  {t.chainToProfiles}
                </Link>
                <p className="text-muted">{t.profileNote}</p>
              </div>
            )}
            <p className="mt-3 text-sm">
              <Link
                to={`/calculators/buckling?section=${sectionKind}&D=${D}&dIn=${dIn}&b=${b}&h=${h}&a=${a}&t=${t2}&material=${materialId}`}
                className="text-accent hover:underline"
              >
                {t.chainToBuckling}
              </Link>
            </p>
          </>
        )}
        <SourceMetaBadge meta={BEAM_META} />
      </CalcPanel>
      <SchemaPanel
        caption={
          locale === "en"
            ? "Technical diagram · dimensions in mm · schematic, not to scale"
            : "Technisch schema · maten in mm · schematisch, niet op schaal"
        }
      >
        {!validLoadKind || !validBeamType || !validMaterial || !axisSelectionValid || !result ? (
          <p>{t.diagramFillPrompt}</p>
        ) : isUDL ? (
          <p>{t.diagramUnavailableUDL}</p>
        ) : result && Lraw != null && posARaw != null && Fraw != null && section && E != null ? (
          <BeamDeflection
            end={beamType === "opgelegd" ? "ss" : "cant"}
            L={Lraw}
            a={posARaw}
            P={Fraw}
            E={E}
            I={section.I}
          />
        ) : (
          <p>{t.diagramFillPrompt}</p>
        )}
      </SchemaPanel>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.guidelinesTitle}
        </h2>
        <Note>{t.guidelinesNote}</Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thRatio}</th>
                <th>{t.thUse}</th>
              </tr>
            </thead>
            <tbody>
              {DEFLECTION_GUIDELINES.map((g) => (
                <tr key={g.label}>
                  <th scope="row" className="normal-case">
                    {g.label}
                  </th>
                  <td>{locale === "nl" ? g.use : g.useEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.engineeringtoolbox.com/beam-deflection-stress-d_1312.html">
          {t.source}
        </SourceLink>
      </section>
    </>
  );
}
