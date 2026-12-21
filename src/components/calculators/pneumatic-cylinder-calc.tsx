import { solvedInput } from "@/lib/calculators/solved-input";
import { BlueprintPaints } from "../blueprint-paints";
import { useId, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams, useLocation, useNavigate } from "react-router-dom";
import {
  airConsumptionPerCycleL,
  airConsumptionPerMinuteL,
  ALL_BORES,
  effectiveForce,
  extendForce,
  cylinderSelection,
  minimumCylinderBore,
  cylinderPressure,
  retractForce,
} from "@/lib/calculators/pneumatic";
import {
  columnCapacity,
  eFor,
  END_CONDITIONS,
  kDesignFor,
  MATERIALS_E,
  rp02For,
  sectionProps,
  type EndConditionId,
} from "@/lib/calculators/knik";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  parseNum,
  ResultGrid,
  SelectInput,
  SourceBadge,
  SourceLink,
  ValidatedNumField,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

// The flow calculator accepts decimal strings (no exponent) from 10⁻⁹ to 10¹².
function flowDecimal(value: number) {
  return value.toLocaleString("en-GB", { useGrouping: false, maximumSignificantDigits: 17 });
}

const CYLINDER_META: EngineeringSourceMeta = {
  basisType: "standard",
  reference: "ISO 15552 / ISO 6432 bore-rod combinations · F = p*A theoretical force model",
  status: "current",
  checkedDate: "2026-09-17",
  validityRange: { nl: "Boring tot Ø320 mm", en: "Bore up to Ø320 mm" },
  assumptions: {
    nl: "ISO 15552/6432 zijn interwisselbaarheid-/montagemaatnormen, geen krachtprestatiegarantie. F = p·A hierboven is theoretisch (geen wrijving); η telt mee in de selectie. Leidingdrukverlies, snelheids-/debietlimieten en demping zitten niet in dit model — reken zelf een veiligheidsfactor.",
    en: "ISO 15552/6432 are interchangeability/mounting-dimension standards, not a force-performance guarantee. F = p*A above is theoretical (no friction); efficiency is included in sizing. Line pressure drop, speed/flow limits and cushioning are not modelled — add your own safety factor.",
  },
  sourceUrl: "https://committee.iso.org/standard/66921.html?browse=ics",
};

const T = {
  nl: {
    heading: "Dubbelwerkende cilinder",
    intro:
      "F = p · A, dubbelwerkende cilinder. Effectieve kracht = 0,1 × p (bar overdruk) × A (mm²) × η. Bij intrekken telt alleen de ringoppervlakte. Geen tegendruk of veiligheidsmarge. Controleer de stang en drukgrenzen bij de fabrikant.",
    forceLabel: "Benodigde kracht F (N)",
    pressureLabel: "Werkdruk p (bar)",
    positiveNumber: "Vul een getal groter dan 0 in.",
    efficiencyNumber: "Vul een getal groter dan 0 en maximaal 1 in.",
    smallerNumber: "Vul een kleiner getal in.",
    fillForcePressure: "Vul een kracht en druk groter dan 0 in.",
    noBore: (p: string) =>
      `Geen standaard boring tot Ø320 mm haalt deze kracht bij ${p} bar. Controleer de toepassing en de toegestane druk.`,
    rodLabel: (rod?: number) => `zuigerstang Ø${rod} mm`,
    recommendedBore: "Aanbevolen boring",
    rod: "Zuigerstang",
    extendForce: "Uittrekkracht",
    retractForce: "Intrekkracht",
    hideBuckling: "Verberg uitknikcontrole zuigerstang",
    showBuckling: "Uitknikcontrole zuigerstang (optioneel)",
    bucklingIntro:
      "Indicatieve Euler-controle van de zuigerstang bij volledig uitgeschoven positie, met dezelfde rekenkern als de knikberekening. Fabrikant-selectietabellen (Festo/SMC) houden ook rekening met speling in de geleiding en een grotere veiligheidsfactor (doorgaans 3,5–5×) — gebruik die voor de uiteindelijke keuze.",
    strokeLabel: "Uitgeschoven lengte L (mm)",
    endConditionLabel: "Inklemming",
    rodMaterialLabel: "Materiaal zuigerstang",
    safetyRatio: "S = F_cr / F_uit",
    bucklingBasisNote:
      "De uitknikcontrole rekent met de beschikbare uittrekkracht F_uit bij deze boring en druk (het geblokkeerde/vastgelopen geval), niet met de opgegeven last F — een cilinder die tegen een aanslag vastloopt levert zijn volledige theoretische kracht, ook als de last zelf lager is.",
    additionalCheckNote:
      "λ ligt onder de Euler-grens: F_cr hierboven is de plooilast (bovengrens), geen geverifieerde kolomcapaciteit. Aanvullende kolomcontrole vereist — zie de Euler-knik rekenhulp.",
    chainToBuckling: "Open deze staaf in de Euler-knik tool →",
    lowSafetyNote: (s: string) =>
      `S = ${s} ligt onder de gangbare fabrikant-marge van 3,5–5× voor pneumatische zuigerstangen. Kies een dikkere stang, een kortere slag, of een grotere boring.`,
    fillLength: "Vul een lengte groter dan 0 in.",
    standardBores: "Standaard boringen",
    thSeries: "Reeks",
    thBore: "Boring",
    thRod: "Zuigerstang",
    thExtendAt: (p: string) => `Uittrekkracht @ ${p} bar`,
    sourceBadge:
      "Boring/zuigerstang-combinaties volgens de gangbare cilindercatalogi (Festo DSBC/DNC, SMC CA2/CQ2) die ISO 15552 en ISO 6432 volgen. Sommige boringen hebben meerdere standaard stangdiameters; controleer de fabrikant-catalogus voor de volledige set. Geen enkele rij is aan een genoemd fabrikant-typenummer gekoppeld; gebruik voor een bestelling de datasheet van één met naam genoemde cilinderfamilie.",
    sourceWiki: "Wikipedia — Pneumatic cylinder",
    copyLoad: (F: string, p: string) => `Last ${F} N bij ${p} bar`,
    copyBore: (bore: number, series: string) => `Aanbevolen boring: Ø${bore} mm (${series})`,
    copyRod: (rod: string) => `Zuigerstang Ø${rod} mm`,
    copyExtend: (n: string) => `Uittrekkracht ${n} N`,
    copyBuckling: (fcr: string, s: string) =>
      `Uitknik zuigerstang (o.b.v. F_uit, geblokkeerd geval): F_cr = ${fcr} N, S = ${s}`,
    hideAir: "Verberg rendement en luchtverbruik",
    showAir: "Rendement en luchtverbruik (optioneel)",
    airIntro:
      "F = p·A is theoretisch: wrijving in zuiger- en stangafdichtingen kost typisch 5-20% van de theoretische kracht. Het luchtverbruik is de vrije-luchthoeveelheid (bij atmosferische druk) die de compressor per cyclus/minuut moet leveren — een gangbare pneumatiek-vuistregelformule, geen ISO-norm.",
    efficiencyLabel: "Cilinderrendement η (0-1)",
    cyclesLabel: "Cycli per minuut",
    effExtendForce: "Effectieve uittrekkracht (met wrijving)",
    effRetractForce: "Effectieve intrekkracht (met wrijving)",
    airPerCycle: "Luchtverbruik per cyclus",
    airPerMinute: "Luchtverbruik per minuut",
    fillAir:
      "Vul een slag en cycli per minuut groter dan 0 in, en een rendement groter dan 0 tot maximaal 1.",
    copyEfficiency: (eta: string, effUit: string, effIn: string) =>
      `Rendement η=${eta}: effectieve uittrekkracht ${effUit} N, intrekkracht ${effIn} N`,
    copyAir: (perCycle: string, perMin: string) =>
      `Luchtverbruik: ${perCycle} Nl/cyclus, ${perMin} Nl/min`,
  },
  en: {
    heading: "Double-acting cylinder",
    intro:
      "F = p · A, double-acting cylinder. Effective force = 0.1 × p (bar gauge) × A (mm²) × η. Retraction uses the annular area. No back pressure or safety margin. Verify rod and pressure limits with the manufacturer.",
    forceLabel: "Required force F (N)",
    pressureLabel: "Working pressure p (bar)",
    positiveNumber: "Enter a number greater than 0.",
    efficiencyNumber: "Enter a number greater than 0 and at most 1.",
    smallerNumber: "Enter a smaller number.",
    fillForcePressure: "Enter a force and pressure greater than 0.",
    noBore: (p: string) =>
      `No standard bore up to Ø320 mm reaches this force at ${p} bar. Check the application and pressure limits.`,
    rodLabel: (rod?: number) => `rod Ø${rod} mm`,
    recommendedBore: "Recommended bore",
    rod: "Rod",
    extendForce: "Extend force",
    retractForce: "Retract force",
    hideBuckling: "Hide rod buckling check",
    showBuckling: "Rod buckling check (optional)",
    bucklingIntro:
      "Indicative Euler check of the rod at fully extended position, using the same calculation core as the buckling tool. Manufacturer selection tables (Festo/SMC) also account for guide clearance and a larger safety factor (typically 3.5–5×) — use those for the final choice.",
    strokeLabel: "Extended length L (mm)",
    endConditionLabel: "End condition",
    rodMaterialLabel: "Rod material",
    safetyRatio: "S = F_cr / F_uit",
    bucklingBasisNote:
      "The buckling check uses the available extend force F_uit at this bore and pressure (the blocked/stalled case), not the requested load F — a cylinder jammed against a hard stop delivers its full theoretical force, even if the actual load is lower.",
    additionalCheckNote:
      "λ is below the Euler limit: F_cr above is the squash load (an upper bound), not a verified column capacity. Additional column assessment required — see the Euler buckling tool.",
    chainToBuckling: "Open this rod in the Euler buckling tool →",
    lowSafetyNote: (s: string) =>
      `S = ${s} is below the typical manufacturer margin of 3.5–5× for pneumatic rods. Choose a thicker rod, a shorter stroke, or a larger bore.`,
    fillLength: "Enter a length greater than 0.",
    standardBores: "Standard bores",
    thSeries: "Series",
    thBore: "Bore",
    thRod: "Rod",
    thExtendAt: (p: string) => `Extend force @ ${p} bar`,
    sourceBadge:
      "Bore/rod combinations per common cylinder catalogs (Festo DSBC/DNC, SMC CA2/CQ2) following ISO 15552 and ISO 6432. Some bores have several standard rod diameters; check the manufacturer catalog for the full set. No row is tied to a named manufacturer type code; for an order, use the datasheet of one named cylinder family.",
    sourceWiki: "Wikipedia — Pneumatic cylinder",
    copyLoad: (F: string, p: string) => `Load ${F} N at ${p} bar`,
    copyBore: (bore: number, series: string) => `Recommended bore: Ø${bore} mm (${series})`,
    copyRod: (rod: string) => `Rod Ø${rod} mm`,
    copyExtend: (n: string) => `Extend force ${n} N`,
    copyBuckling: (fcr: string, s: string) =>
      `Rod buckling (based on F_uit, blocked case): F_cr = ${fcr} N, S = ${s}`,
    hideAir: "Hide efficiency and air consumption",
    showAir: "Efficiency and air consumption (optional)",
    airIntro:
      "F = p*A is theoretical: piston/rod seal friction typically costs 5-20% of the theoretical force. Air consumption is the free-air volume (at atmospheric pressure) the compressor must supply per cycle/minute — a common pneumatics rule-of-thumb formula, not an ISO standard.",
    efficiencyLabel: "Cylinder efficiency η (0-1)",
    cyclesLabel: "Cycles per minute",
    effExtendForce: "Effective extend force (with friction)",
    effRetractForce: "Effective retract force (with friction)",
    airPerCycle: "Air consumption per cycle",
    airPerMinute: "Air consumption per minute",
    fillAir:
      "Enter stroke and cycles per minute greater than 0, and efficiency greater than 0 up to 1.",
    copyEfficiency: (eta: string, effUit: string, effIn: string) =>
      `Efficiency eta=${eta}: effective extend force ${effUit} N, retract force ${effIn} N`,
    copyAir: (perCycle: string, perMin: string) =>
      `Air consumption: ${perCycle} Nl/cycle, ${perMin} Nl/min`,
  },
};

export function PneumaticCylinderCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [returnForce, setReturnForce] = useState(search.get("fr") ?? "");
  const [available, setAvailable] = useState(search.get("available") ?? search.get("p") ?? "6");
  const [force, setForce] = useState(search.get("f") ?? "1000");
  const [pressure, setPressure] = useState(search.get("p") ?? "6");
  const [stroke, setStroke] = useState(search.get("l") ?? "300");
  const [endCondition, setEndCondition] = useState<EndConditionId>(
    (search.get("end") as EndConditionId) ?? "fc",
  );
  const [materialId, setMaterialId] = useState(search.get("material") ?? "staal");
  const [efficiency, setEfficiency] = useState(search.get("eta") ?? "0.9");
  const [cyclesPerMin, setCyclesPerMin] = useState(search.get("cpm") ?? "10");

  const nl = locale === "nl";
  function fmt(n: number, digits = 2) {
    return n.toLocaleString(nl ? "nl-NL" : "en-GB", {
      useGrouping: false,
      maximumFractionDigits: digits,
      ...(Math.abs(n) > 0 && (Math.abs(n) < 0.01 || Math.abs(n) > 1e8)
        ? { notation: "scientific", maximumFractionDigits: 5 }
        : {}),
    });
  }
  const [mode, setMode] = useState(search.get("mode") ?? "bore");
  const areaId = useId();
  const [direction, setDirection] = useState(search.get("dir") ?? "extend");
  const [diameter, setDiameter] = useState(search.get("D") ?? "50");
  const [shaft, setShaft] = useState(search.get("d") ?? "");
  const [rodSource, setRodSource] = useState(
    search.get("rodSource") === "assumed" ? "assumed" : search.has("d") ? "input" : "auto",
  );
  const [keepLoads, setKeepLoads] = useState(search.get("keepLoads") === "1");
  const sizing = mode === "bore";
  const solvingPressure = mode === "pressure";
  const solvingForce = mode === "force";
  const retract = direction === "retract";
  const both = direction === "both";
  const directionLabel = both
    ? nl
      ? "Beide richtingen"
      : "Both directions"
    : retract
      ? t.retractForce
      : t.extendForce;
  useEffect(() => {
    const next = new URLSearchParams(search);
    const set = (k: string, v: string) => next.set(k, v);
    set("mode", mode);
    set("dir", direction);
    set("D", diameter);
    if (rodSource === "auto") next.delete("d");
    else set("d", shaft);
    if (rodSource === "assumed") set("rodSource", rodSource);
    else next.delete("rodSource");
    if (keepLoads) set("keepLoads", "1");
    else next.delete("keepLoads");
    set("f", force);
    if (both || returnForce) set("fr", returnForce);
    else next.delete("fr");
    if (solvingPressure || available !== pressure) set("available", available);
    else next.delete("available");
    set("p", pressure);
    set("l", stroke);
    next.set("end", endCondition);
    next.set("material", materialId);
    set("eta", efficiency);
    set("cpm", cyclesPerMin);
    navigate({ search: next.toString(), hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    force,
    returnForce,
    available,
    pressure,
    stroke,
    endCondition,
    materialId,
    efficiency,
    cyclesPerMin,
    mode,
    direction,
    diameter,
    shaft,
    rodSource,
    keepLoads,
  ]);

  const etaVal = parseNum(efficiency);
  const D = parseNum(diameter);
  const defaultRod = ALL_BORES.find((row) => row.bore >= (D ?? 0))?.rods[0];
  const d =
    rodSource === "auto"
      ? D != null && defaultRod != null && D > defaultRod
        ? defaultRod
        : null
      : parseNum(shaft);
  const validGeometry =
    D != null && d != null && D > d && d > 0 && Number.isFinite(extendForce(D, 1));
  const F = solvingForce ? null : parseNum(force);
  const returnN = parseNum(returnForce);
  const supply = parseNum(available);
  const invalidReturn = both && !solvingForce && (returnN === null || returnN <= 0);
  const required =
    solvingPressure && validGeometry && F != null && etaVal != null
      ? cylinderPressure(F, D, d, etaVal, retract)
      : null;
  const requiredReturn =
    both && solvingPressure && validGeometry && returnN != null && etaVal != null
      ? cylinderPressure(returnN, D, d, etaVal, true)
      : null;
  const p = solvingPressure
    ? both
      ? required !== null && requiredReturn !== null
        ? Math.max(required, requiredReturn)
        : null
      : required
    : parseNum(pressure);
  const pressureNote =
    solvingPressure && p !== null
      ? [
          nl
            ? "Rekenwaarde. Controleer de toelaatbare werkdruk bij de fabrikant."
            : "Calculated value. Check the manufacturer’s pressure rating.",
          supply !== null && supply > 0 && p - supply > 4 * Number.EPSILON * p
            ? (nl ? "Onvoldoende beschikbare druk" : "Insufficient available pressure") +
              " (" +
              fmt(supply, 4) +
              " bar)."
            : "",
        ]
          .filter(Boolean)
          .join(" ")
      : "";
  const L = parseNum(stroke);
  const pressureForCalculation =
    p != null && p > 0 && ALL_BORES.every((row) => Number.isFinite(extendForce(row.bore, p)))
      ? p
      : null;

  const selection = useMemo(
    () =>
      sizing && !invalidReturn && F != null && pressureForCalculation != null && etaVal != null
        ? cylinderSelection(F, pressureForCalculation, etaVal, retract, both ? returnN! : undefined)
        : null,
    [sizing, F, pressureForCalculation, etaVal, retract, both, invalidReturn, returnN],
  );
  const recommended = useMemo(
    () =>
      sizing
        ? selection
        : validGeometry &&
            pressureForCalculation != null &&
            Number.isFinite(extendForce(D, pressureForCalculation)) &&
            retractForce(D, d, pressureForCalculation) > 0
          ? { series: nl ? "Eigen maat" : "Custom", bore: D, rod: d }
          : null,
    [sizing, selection, validGeometry, pressureForCalculation, D, d, nl],
  );
  const rod = recommended?.rod;
  const validMode =
    (solvingForce || solvingPressure || sizing) && (retract || both || direction === "extend");
  const candidateRod = rodSource === "auto" ? (selection?.rod ?? null) : d;
  const minimum =
    sizing && !invalidReturn && F != null && pressureForCalculation != null && etaVal != null
      ? minimumCylinderBore(
          F,
          pressureForCalculation,
          etaVal,
          candidateRod,
          retract,
          both ? returnN! : undefined,
        )
      : null;
  const extensionOnly = !retract && !both;
  const rodFits =
    candidateRod != null && candidateRod > 0 && (minimum == null || candidateRod < minimum);
  const sizingRod = rodSource !== "input" && !rodFits ? null : candidateRod;
  const rodError = sizing && !extensionOnly && !rodFits;
  const displayedRod = sizing ? sizingRod : d;
  const rodNote = (sizing ? !rodFits : !validGeometry)
    ? nl
      ? "Vul de werkelijke stangdiameter in, kleiner dan de boring. De uittrekkracht hangt alleen van de volle zuigeroppervlakte af bij gelijke druk en rendement."
      : "Enter the actual rod diameter, smaller than the bore. At fixed pressure and efficiency, extension force depends only on the full piston area."
    : rodSource === "input"
      ? nl
        ? "Ingevoerde stang"
        : "Entered rod"
      : nl
        ? "Aangenomen stang uit de tabel. Vul de werkelijke maat in."
        : "Assumed rod from the table. Enter the actual diameter.";
  const minimumLabel = nl ? "Theoretische minimumboring" : "Theoretical minimum bore";
  const stockNote = nl
    ? "Vergelijking met standaardmaat. De stang is een tabelaanname, controleer het fabrikantblad."
    : "Standard size comparison. The rod is assumed from the table. Check the manufacturer’s data sheet.";
  const margin = (inside: boolean) => {
    const target = inside && both ? returnN : F;
    if (!selection || p == null || target == null || etaVal == null) return "";
    const capacity =
      (inside ? retractForce(selection.bore, selection.rod, p) : extendForce(selection.bore, p)) *
      etaVal;
    const reserve = Math.max(0, capacity - target);
    const percent = (reserve / target) * 100;
    return (
      (nl ? "Krachtreserve" : "Force margin") +
      " · " +
      (inside ? t.retractForce : t.extendForce) +
      " " +
      fmt(reserve) +
      " N" +
      (Number.isFinite(percent) ? " (" + fmt(percent) + "%)" : "")
    );
  };
  const margins = selection ? (both ? [false, true] : [retract]).map(margin).join(" · ") : "";
  function changeMode(next: string) {
    if (sizing) {
      setDiameter(minimum != null && !rodError ? solvedInput(minimum, diameter, locale) : "");
      if (rodSource !== "input") {
        setShaft(sizingRod == null ? "" : solvedInput(sizingRod, shaft, locale));
        setRodSource("assumed");
      }
    }
    if (!sizing && rodSource === "auto" && d != null) {
      setShaft(solvedInput(d, shaft, locale));
      setRodSource("assumed");
    }
    if (solvingPressure) setPressure(p == null ? "" : solvedInput(p, pressure, locale));
    if (solvingForce && !keepLoads) {
      const valid = recommended && p != null && etaVal != null && etaVal > 0 && etaVal <= 1;
      if (both)
        setReturnForce(
          valid
            ? solvedInput(
                retractForce(recommended.bore, recommended.rod, p) * etaVal,
                returnForce,
                locale,
              )
            : "",
        );
      setForce(
        valid
          ? solvedInput(
              (retract
                ? retractForce(recommended.bore, recommended.rod, p)
                : extendForce(recommended.bore, p)) * etaVal,
              force,
              locale,
            )
          : "",
      );
    }
    // A non-controlling load can be smaller than capacity. Keep it until the point is edited.
    setKeepLoads(
      next === "force" &&
        both &&
        !invalidReturn &&
        !rodError &&
        (sizing ? minimum != null : p != null),
    );
    setMode(next);
  }
  const label = (x: { label: string; labelEn: string }) => (locale === "nl" ? x.label : x.labelEn);

  const validEnd = END_CONDITIONS.some((c) => c.id === endCondition);
  const endError =
    locale === "nl"
      ? "Kies een inklemming uit de lijst voor de knikcontrole."
      : "Choose an end condition from the list for the buckling check.";
  const validMaterial = MATERIALS_E.some((m) => m.id === materialId);
  const materialError =
    locale === "nl"
      ? "Kies een stangmateriaal uit de lijst voor de knikcontrole."
      : "Choose a rod material from the list for the buckling check.";

  const bucklingCandidate = useMemo(() => {
    if (!validMaterial || !validEnd) return null;
    if (!recommended || rod == null || L == null || !(L > 0) || p == null) return null;
    const section = sectionProps("rond", { D: rod });
    if (!section) return null;
    // Buckling is checked against the cylinder's own available extend force
    // (the blocked/stalled case), not the requested load F — see
    // bucklingBasisNote. A stalled or end-of-stroke cylinder can exert its
    // full theoretical force on the rod regardless of the nominal load.
    const F_uit = extendForce(recommended.bore, p);
    return columnCapacity({
      L,
      k: kDesignFor(endCondition),
      E: eFor(materialId),
      I: section.I,
      A: section.A,
      F: F_uit,
      rp02: rp02For(materialId),
    });
  }, [recommended, rod, L, p, endCondition, materialId, validMaterial, validEnd]);

  const cyclesVal = parseNum(cyclesPerMin);
  const bucklingIsFinite =
    bucklingCandidate != null &&
    Number.isFinite(bucklingCandidate.Fcr) &&
    Number.isFinite(bucklingCandidate.lambda) &&
    (bucklingCandidate.safety == null || Number.isFinite(bucklingCandidate.safety));
  const qCycleCandidate =
    recommended && rod != null && p != null && L != null && L > 0
      ? airConsumptionPerCycleL(recommended.bore, rod, L, p)
      : null;
  const strokeOverflows =
    L != null &&
    L > 0 &&
    ((bucklingCandidate != null && !bucklingIsFinite) ||
      (qCycleCandidate != null && !Number.isFinite(qCycleCandidate)));
  const strokeError =
    L == null || L <= 0 ? t.positiveNumber : strokeOverflows ? t.smallerNumber : undefined;
  const flowInputs =
    recommended &&
    L != null &&
    !strokeError &&
    pressureForCalculation != null &&
    [recommended.bore, recommended.rod, L, pressureForCalculation].every(
      (n) => n >= 1e-9 && n <= 1e12,
    )
      ? {
          bore: flowDecimal(recommended.bore),
          rod: flowDecimal(recommended.rod),
          stroke: flowDecimal(L),
          pressure: flowDecimal(pressureForCalculation),
        }
      : null;
  const efficiencyError =
    etaVal == null || etaVal <= 0 || etaVal > 1 ? t.efficiencyNumber : undefined;
  const qMinCandidate =
    qCycleCandidate != null && Number.isFinite(qCycleCandidate) && cyclesVal != null
      ? airConsumptionPerMinuteL(qCycleCandidate, cyclesVal)
      : null;
  const cyclesError =
    cyclesVal == null || cyclesVal <= 0
      ? t.positiveNumber
      : qMinCandidate != null && !Number.isFinite(qMinCandidate)
        ? t.smallerNumber
        : undefined;
  const buckling = bucklingIsFinite ? bucklingCandidate : null;
  const [strokeValidationVisible, setStrokeValidationVisible] = useState(
    search.has("l") && Boolean(strokeError),
  );
  const [showBuckling, setShowBuckling] = useState(
    !validMaterial || !validEnd || (search.has("l") && strokeError !== undefined),
  );
  const [showAir, setShowAir] = useState(
    (search.has("l") && strokeError !== undefined) ||
      (search.has("eta") && efficiencyError !== undefined) ||
      (search.has("cpm") && cyclesError !== undefined),
  );
  const efficiencyResult = useMemo(() => {
    if (!recommended || rod == null || p == null || etaVal == null || efficiencyError) return null;
    const effUit = effectiveForce(extendForce(recommended.bore, p), etaVal);
    const effIn = effectiveForce(retractForce(recommended.bore, rod, p), etaVal);
    const values = { effUit, effIn };
    return Object.values(values).every((value) => value != null && Number.isFinite(value))
      ? values
      : null;
  }, [recommended, rod, p, efficiencyError, etaVal]);
  const airResult =
    qCycleCandidate != null &&
    qMinCandidate != null &&
    Number.isFinite(qCycleCandidate) &&
    Number.isFinite(qMinCandidate) &&
    !strokeError &&
    !cyclesError
      ? { qCycle: qCycleCandidate, qMin: qMinCandidate }
      : null;

  const copy = useMemo(() => {
    if (!recommended || p == null) return "";
    const extend = extendForce(recommended.bore, p);
    const lines = [
      t.intro,
      directionLabel,
      ...(both && F != null
        ? [
            t.extendForce +
              " " +
              fmt(F) +
              " N · " +
              t.retractForce +
              " " +
              fmt(returnN!) +
              " N · " +
              fmt(p, 4) +
              " bar",
          ]
        : [F != null ? t.copyLoad(fmt(F), fmt(p, 4)) : fmt(p, 4) + " bar"]),
      ...(pressureNote ? [pressureNote] : []),
      ...(sizing && minimum != null
        ? [
            minimumLabel +
              " Ø" +
              fmt(minimum, 4) +
              " mm · " +
              (!extensionOnly && sizingRod != null
                ? t.rod + " Ø" + fmt(sizingRod, 4) + " mm · "
                : "") +
              rodNote,
            stockNote,
            margins,
          ]
        : [rodNote]),
      sizing
        ? t.copyBore(recommended.bore, recommended.series)
        : "Ø" + fmt(recommended.bore) + " mm",
      t.copyRod(fmt(recommended.rod, 4)),
      t.copyExtend(fmt(extend)),
    ];
    if (buckling) {
      lines.push(t.copyBuckling(fmt(buckling.Fcr), fmt(buckling.safety ?? 0, 2)));
      lines.push(t.bucklingBasisNote);
      if (!buckling.verifiedCapacity) lines.push(t.additionalCheckNote);
      else if (buckling.safety != null && buckling.safety < 3.5)
        lines.push(t.lowSafetyNote(fmt(buckling.safety, 2)));
    }
    if (efficiencyResult) {
      lines.push(
        t.copyEfficiency(
          fmt(etaVal!, 8),
          fmt(efficiencyResult.effUit),
          fmt(efficiencyResult.effIn),
        ),
      );
    }
    if (airResult) {
      lines.push(t.copyAir(fmt(airResult.qCycle), fmt(airResult.qMin)));
    }
    lines.push(metaCopyLine(CYLINDER_META, locale));
    return lines.join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    recommended,
    F,
    p,
    rod,
    buckling,
    efficiencyResult,
    airResult,
    etaVal,
    locale,
    directionLabel,
    sizing,
    both,
    pressureNote,
    returnN,
    minimum,
    sizingRod,
    extensionOnly,
    rodNote,
    stockNote,
    minimumLabel,
    margins,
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
          <Field label={nl ? "Bereken" : "Calculate"}>
            <SelectInput id="pneu-mode" value={mode} onChange={changeMode}>
              <option value="bore">{t.thBore}</option>
              <option value="force">{nl ? "Kracht" : "Force"}</option>
              <option value="pressure">{nl ? "Benodigde druk" : "Required pressure"}</option>
            </SelectInput>
          </Field>
          <Field label={nl ? "Richting" : "Direction"}>
            <SelectInput
              id="pneu-dir"
              value={direction}
              onChange={(value) => {
                setDirection(value);
                setKeepLoads(false);
              }}
            >
              <option value="extend">{t.extendForce}</option>
              <option value="retract">{t.retractForce}</option>
              <option value="both">{nl ? "Beide richtingen" : "Both directions"}</option>
            </SelectInput>
          </Field>
          {!sizing && (
            <ValidatedNumField
              label={t.thBore + " D (mm)"}
              id="pneu-bore"
              value={diameter}
              onChange={(value) => {
                setDiameter(value);
                setKeepLoads(false);
              }}
              error={D == null || D <= 0 ? t.positiveNumber : undefined}
            />
          )}
          <div>
            <ValidatedNumField
              label={t.rod + " d (mm)"}
              id="pneu-rod"
              value={
                rodSource !== "input"
                  ? displayedRod == null
                    ? ""
                    : solvedInput(displayedRod, null, locale)
                  : shaft
              }
              onChange={(value) => {
                setShaft(value);
                setRodSource("input");
                setKeepLoads(false);
              }}
              validateInitially={search.has("d")}
              error={
                sizing
                  ? !rodFits
                    ? "0 < d < D"
                    : undefined
                  : !validGeometry
                    ? "0 < d < D"
                    : undefined
              }
            />
            <p className="mt-1 text-xs text-muted">{rodNote}</p>
          </div>
          {!solvingForce && (
            <ValidatedNumField
              label={both ? t.extendForce + " (N)" : t.forceLabel}
              id="pneu-force"
              validateInitially={search.has("f")}
              value={force}
              onChange={setForce}
              error={F == null || F <= 0 ? t.positiveNumber : undefined}
            />
          )}
          {both && !solvingForce && (
            <ValidatedNumField
              label={t.retractForce + " (N)"}
              id="pneu-return-force"
              validateInitially={search.has("fr")}
              value={returnForce}
              onChange={setReturnForce}
              error={invalidReturn ? t.positiveNumber : undefined}
            />
          )}
          {solvingPressure && (
            <ValidatedNumField
              label={
                nl ? "Beschikbare druk (bar, optioneel)" : "Available pressure (bar, optional)"
              }
              id="pneu-available"
              validateInitially={search.has("available")}
              value={available}
              onChange={setAvailable}
              error={
                available.trim() && (supply === null || supply <= 0) ? t.positiveNumber : undefined
              }
            />
          )}
          {!solvingPressure && (
            <ValidatedNumField
              label={t.pressureLabel}
              id="pneu-pressure"
              validateInitially={search.has("p")}
              value={pressure}
              onChange={(v) => {
                setKeepLoads(false);
                setPressure(v);
                setAvailable(v);
              }}
              error={
                p == null || p <= 0
                  ? t.positiveNumber
                  : pressureForCalculation == null
                    ? t.smallerNumber
                    : undefined
              }
            />
          )}
          <ValidatedNumField
            label={t.efficiencyLabel}
            id="pneu-efficiency"
            validateInitially={search.has("eta")}
            value={efficiency}
            onChange={(value) => {
              setEfficiency(value);
              setKeepLoads(false);
            }}
            error={efficiencyError}
          />
        </div>
        {!validMode ||
        invalidReturn ||
        rodError ||
        efficiencyError ||
        (!sizing && (!validGeometry || !recommended)) ||
        (!solvingForce && (F == null || F <= 0)) ||
        pressureForCalculation == null ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {!validMode
              ? nl
                ? "Kies rekenwijze en richting"
                : "Choose calculation and direction"
              : invalidReturn
                ? t.positiveNumber
                : (efficiencyError ??
                  (rodError || (!sizing && !validGeometry) ? "0 < d < D" : t.fillForcePressure))}
          </p>
        ) : !recommended ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {minimum != null && (
              <>
                {minimumLabel} Ø{fmt(minimum, 4)} mm ·{" "}
              </>
            )}
            {t.noBore(fmt(pressureForCalculation, 4))}
          </p>
        ) : (
          <>
            <p className="mt-5 text-sm text-muted">
              {selection && (
                <>
                  {stockNote} <br />
                </>
              )}
              {recommended.series} · Ø{fmt(recommended.bore)} mm · {t.rod} Ø{fmt(recommended.rod)}{" "}
              mm
            </p>
            {(both ? [false, true] : [retract]).map((inside) => (
              <div key={String(inside)} className="mt-4 flex items-center gap-4 text-sm">
                <svg
                  role="img"
                  aria-label={inside ? t.retractForce : t.extendForce}
                  viewBox="0 0 104 104"
                  width="96"
                  height="96"
                  className="shrink-0 tool-blueprint"
                  fill="none"
                  stroke="currentColor"
                >
                  <BlueprintPaints id={areaId + inside} />
                  <g transform="translate(52 52)">
                    <circle
                      className="bp-profile"
                      pathLength="1"
                      r="40"
                      fill={`url(#${areaId}${inside}-sleeve)`}
                      stroke="var(--bp-teal, #48e5d0)"
                      strokeWidth="1.75"
                    />
                    {inside && (
                      <circle
                        className="bp-detail"
                        r={(40 * recommended.rod) / recommended.bore}
                        fill={`url(#${areaId}${inside}-steel)`}
                      />
                    )}
                    <circle className="bp-detail" r="45" />
                    <path className="bp-axis" d="M-51 0H51M0 -51V51" />
                  </g>
                </svg>
                <span>
                  {inside ? t.retractForce : t.extendForce}
                  <br />A = π × {inside ? "(D² − d²)" : "D²"} / 4
                </span>
              </div>
            ))}
            <ResultGrid
              items={[
                ...(selection
                  ? [
                      { label: t.recommendedBore, value: "Ø" + selection.bore + " mm" },
                      {
                        label:
                          extensionOnly || sizingRod == null
                            ? minimumLabel
                            : minimumLabel + " · " + t.rod + " Ø" + fmt(sizingRod, 4) + " mm",
                        value: minimum == null ? "—" : "Ø" + fmt(minimum, 4) + " mm",
                      },
                    ]
                  : []),
                ...(solvingPressure
                  ? [
                      {
                        label: nl ? "Benodigde druk" : "Required pressure",
                        value: fmt(pressureForCalculation, 4) + " bar",
                      },
                    ]
                  : []),
                ...[retract, !retract].map((inside) => ({
                  label: inside ? t.effRetractForce : t.effExtendForce,
                  value:
                    fmt((inside ? efficiencyResult?.effIn : efficiencyResult?.effUit) ?? 0) + " N",
                })),
                {
                  label: t.extendForce + " (η=1)",
                  value: fmt(extendForce(recommended.bore, pressureForCalculation)) + " N",
                },
                {
                  label: t.retractForce + " (η=1)",
                  value:
                    fmt(retractForce(recommended.bore, recommended.rod, pressureForCalculation)) +
                    " N",
                },
              ]}
            />
            {margins && <p className="mt-3 text-sm">{margins}</p>}
            {pressureNote && (
              <p role="status" className="my-3 text-sm">
                {pressureNote}
              </p>
            )}
            {selection && (
              <button
                type="button"
                className="my-3 rounded-md border border-accent px-3 py-2 text-sm text-accent"
                onClick={() => {
                  setDiameter(String(selection.bore));
                  setShaft(String(selection.rod));
                  setRodSource("assumed");
                  setMode("pressure");
                }}
              >
                {nl ? "Bereken druk met adviesmaat" : "Use recommended size for pressure"} Ø
                {selection.bore}/{selection.rod}
              </button>
            )}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>

            {flowInputs && (
              <section className="mt-5 rounded-md border border-border-strong bg-bg p-4">
                <h3 className="font-display text-base font-semibold text-ink">
                  {nl ? "Benodigd luchtdebiet" : "Required air flow"}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {selection &&
                    (nl ? "Standaardmaat" : "Standard size") +
                      " Ø" +
                      selection.bore +
                      "/" +
                      selection.rod +
                      " mm. "}
                  {nl
                    ? `Boring en stang gaan mee. Controleer de slag (${fmt(Number(flowInputs.stroke))} mm) en de kamerdruk (${fmt(pressureForCalculation, 4)} bar overdruk). Vul de gewenste snelheid in.`
                    : `Bore and rod carry over. Check the stroke (${fmt(Number(flowInputs.stroke))} mm) and chamber pressure (${fmt(pressureForCalculation, 4)} bar gauge). Enter the desired speed.`}
                  {solvingPressure &&
                    (nl
                      ? " De berekende druk is geen bevestiging van de beschikbare druk."
                      : " The calculated pressure does not establish available pressure.")}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-6">
                  {(both ? ["extend", "retract"] : [direction]).map((dir) => (
                    <Link
                      key={dir}
                      className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4"
                      to={
                        "/calculators/pneumatic-flow?" +
                        new URLSearchParams({
                          ...flowInputs,
                          direction: dir,
                          solve: "flow",
                          speed: "",
                        })
                      }
                    >
                      {dir === "extend"
                        ? nl
                          ? "Debiet bij uitschuiven"
                          : "Flow on extension"
                        : nl
                          ? "Debiet bij inschuiven"
                          : "Flow on retraction"}{" "}
                      →
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <button
              type="button"
              onClick={() => setShowBuckling((s) => !s)}
              aria-expanded={showBuckling}
              aria-controls="pneu-buckling-panel"
              className="mt-6 text-sm font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
            >
              {showBuckling ? t.hideBuckling : t.showBuckling}
            </button>
            {showBuckling ? (
              <div
                id="pneu-buckling-panel"
                className="mt-4 rounded-lg border border-border bg-bg p-4"
              >
                <Note>{t.bucklingIntro}</Note>
                <Note>{t.bucklingBasisNote}</Note>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <ValidatedNumField
                    label={t.strokeLabel}
                    id="pneu-stroke"
                    validateInitially={search.has("l")}
                    validationVisible={strokeValidationVisible && Boolean(strokeError)}
                    onValidationVisible={() => setStrokeValidationVisible(true)}
                    value={stroke}
                    onChange={setStroke}
                    error={strokeError}
                  />
                  <Field label={t.endConditionLabel}>
                    <SelectInput
                      id="pneu-end"
                      value={validEnd ? endCondition : ""}
                      aria-invalid={!validEnd || undefined}
                      aria-describedby={!validEnd ? "pneu-end-error" : undefined}
                      onChange={(v) => setEndCondition(v as EndConditionId)}
                    >
                      {!validEnd && (
                        <option value="" disabled>
                          {locale === "nl" ? "Kies een inklemming" : "Choose an end condition"}
                        </option>
                      )}
                      {END_CONDITIONS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {label(c)}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label={t.rodMaterialLabel}>
                    <SelectInput
                      id="pneu-material"
                      value={validMaterial ? materialId : ""}
                      onChange={setMaterialId}
                      aria-invalid={!validMaterial || undefined}
                      aria-describedby={!validMaterial ? "pneu-material-error" : undefined}
                    >
                      {!validMaterial && (
                        <option value="" disabled>
                          {locale === "nl" ? "Kies een stangmateriaal" : "Choose a rod material"}
                        </option>
                      )}
                      {MATERIALS_E.map((m) => (
                        <option key={m.id} value={m.id}>
                          {label(m)}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>
                {!validEnd && (
                  <p id="pneu-end-error" className="mt-4 text-sm text-muted" role="status">
                    {endError}
                  </p>
                )}
                {!validMaterial ? (
                  <p id="pneu-material-error" className="mt-4 text-sm text-muted" role="status">
                    {materialError}
                  </p>
                ) : !validEnd ? null : buckling ? (
                  <>
                    <ResultGrid
                      items={[
                        { label: "F_cr", value: `${fmt(buckling.Fcr)} N` },
                        { label: t.safetyRatio, value: fmt(buckling.safety ?? 0, 2) },
                        { label: "λ", value: fmt(buckling.lambda, 1) },
                      ]}
                    />
                    {!buckling.verifiedCapacity ? (
                      <Note>{t.additionalCheckNote}</Note>
                    ) : buckling.safety != null && buckling.safety < 3.5 ? (
                      <Note>{t.lowSafetyNote(fmt(buckling.safety, 2))}</Note>
                    ) : null}
                    {rod != null ? (
                      <p className="mt-3 text-sm">
                        <Link
                          to={`/calculators/buckling?section=rond&D=${rod}&L=${stroke}&end=${endCondition}&material=${materialId}`}
                          className="text-accent hover:underline"
                        >
                          {t.chainToBuckling}
                        </Link>
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="mt-4 text-sm text-muted">{t.fillLength}</p>
                )}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setShowAir((s) => !s)}
              aria-expanded={showAir}
              aria-controls="pneu-air-panel"
              className="mt-3 text-sm font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
            >
              {showAir ? t.hideAir : t.showAir}
            </button>
            {showAir ? (
              <div id="pneu-air-panel" className="mt-4 rounded-lg border border-border bg-bg p-4">
                <Note>{t.airIntro}</Note>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <ValidatedNumField
                    label={t.strokeLabel}
                    id="pneu-air-stroke"
                    validateInitially={search.has("l")}
                    validationVisible={strokeValidationVisible && Boolean(strokeError)}
                    onValidationVisible={() => setStrokeValidationVisible(true)}
                    value={stroke}
                    onChange={setStroke}
                    error={strokeError}
                  />
                  <ValidatedNumField
                    label={t.cyclesLabel}
                    id="pneu-cycles"
                    validateInitially={search.has("cpm")}
                    value={cyclesPerMin}
                    onChange={setCyclesPerMin}
                    error={cyclesError}
                  />
                </div>
                {efficiencyResult || airResult ? (
                  <ResultGrid
                    items={
                      [
                        airResult
                          ? { label: t.airPerCycle, value: `${fmt(airResult.qCycle)} Nl` }
                          : null,
                        airResult
                          ? { label: t.airPerMinute, value: `${fmt(airResult.qMin)} Nl/min` }
                          : null,
                      ].filter(Boolean) as { label: string; value: string }[]
                    }
                  />
                ) : null}
                {!efficiencyResult || !airResult ? (
                  <p className="mt-4 text-sm text-muted">{t.fillAir}</p>
                ) : null}
              </div>
            ) : null}
          </>
        )}
        <SourceMetaBadge meta={CYLINDER_META} />
      </CalcPanel>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.standardBores} · η = 1
        </h2>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thSeries}</th>
                <th>{t.thBore}</th>
                <th>{t.thRod}</th>
                <th>
                  {t.thExtendAt(
                    pressureForCalculation == null ? "—" : fmt(pressureForCalculation, 4),
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              {ALL_BORES.map((row) => {
                const isActive =
                  recommended?.bore === row.bore && recommended.series === row.series;
                return (
                  <tr key={`${row.series}-${row.bore}`} className={isActive ? "is-active" : ""}>
                    <th scope="row" className="normal-case">
                      {row.series}
                    </th>
                    <td>Ø{row.bore} mm</td>
                    <td>Ø{row.rods.join(" / ")} mm</td>
                    <td>
                      {pressureForCalculation == null
                        ? "—"
                        : `${fmt(extendForce(row.bore, pressureForCalculation))} N`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SourceBadge>{t.sourceBadge}</SourceBadge>
        <SourceLink href="https://en.wikipedia.org/wiki/Pneumatic_cylinder">
          {t.sourceWiki}
        </SourceLink>
      </section>
    </>
  );
}
