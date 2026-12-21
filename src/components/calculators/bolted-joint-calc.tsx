import { BoltDrawing } from "./direct-drawings";
import { numberFor } from "@/lib/i18n/number";
import { SolveFor } from "@/components/calculators/solve-for";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  boltSafetyStatus,
  clampStatus,
  computeBoltedJoint,
  fmtBoltedJoint,
} from "@/lib/calculators/bolted-joint";
import {
  PROPERTY_CLASSES,
  STRESS_AREA,
  THREAD_SIZES,
  yieldStress,
  type ThreadSize,
} from "@/lib/calculators/fasteners";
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
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

const BOLTED_JOINT_META: EngineeringSourceMeta = {
  basisType: "physics",
  reference: "Simplified concentric bolt-load / clamp-force model based on VDI 2230 concepts",
  status: "estimate",
  checkedDate: "2026-09-17",
  validityRange: {
    nl: "Concentrische, statische axiale belasting — geen excentrische/buiglast, geen dwarskracht, geen vermoeiing",
    en: "Concentric, static axial load only — no eccentric/bending load, no transverse load, no fatigue",
  },
  assumptions: {
    nl: "Axiale boutspanning bij montage vóór zetten en in bedrijf na zetten, plus de restklemkracht. Zonder aandraaitorsie of spreiding in de voorspanning. De belastingsfactor Φ, settingverlies F_Z en de vereiste restklemkracht zijn eigen invoer (uit tabel of meting) — dit is geen volledige verbindingsdimensionering. De caution-drempels (10% marge op F_Kerf, S_F tussen 1,0-1,2) zijn Mechify-screeningscriteria, geen letterlijke VDI 2230-tabelwaarden — VDI 2230 schrijft zelf geen vaste veiligheidsfactor voor.",
    en: "Axial bolt stress at assembly before settlement and in service after settlement, plus residual clamp load. Excludes tightening torsion and preload scatter. The load factor Φ, embedding loss F_Z and the required residual clamp load are your own input (from a table or measurement) — this is not a full joint dimensioning. The caution thresholds (10% margin on F_Kerf, S_F between 1.0-1.2) are Mechify screening criteria, not literal VDI 2230 table values — VDI 2230 itself does not mandate one fixed safety factor.",
  },
  verification: {
    nl: "Voor een kritieke of excentrisch/dynamisch belaste verbinding: gebruik een volledige VDI 2230-berekening (settingtabel, torsie tijdens aandraaien, vermoeiingscontrole).",
    en: "For a critical or eccentrically/dynamically loaded joint: use a full VDI 2230 calculation (embedding table, tightening torsion, fatigue check).",
  },
};

const T = {
  nl: {
    heading: "Boutlast en klemkracht — vereenvoudigd model",
    intro:
      "Schat restklemkracht en maximale boutkracht op basis van VDI-concepten voor een concentrische, statisch axiaal belaste boutverbinding: blijft de verbinding geklemd (F_KR), blijft de bout onder de vloeigrens (F_Smax)? Dit is geen volledige VDI 2230-verificatie.",
    inputSection: "Bout en voorspanning",
    threadSize: "Draadmaat",
    propertyClass: "Sterkteklasse",
    preload: "Montagevoorspankracht F_V (kN)",
    embedding: "Settingverlies F_Z (kN)",
    loadFactor: "Belastingsfactor Φ (0-1)",
    workingLoad: "Externe bedrijfslast per bout F_A (kN)",
    requiredClamp: "Vereiste restklemkracht F_Kerf (kN)",
    resultsSection: "Resultaat",
    assembly: "Montage vóór zetten (alleen axiaal)",
    assemblyFail:
      "Montagevoorspanning overschrijdt de vloeigrens. Zetverlies maakt dit niet ongedaan. Bedrijfswaarden zijn uitsluitend indicatief.",
    assemblyCaution:
      "Montage op of dicht bij de vloeigrens. Controleer ook aandraaitorsie en spreiding.",
    assemblyOk:
      "Axiale montagespanning onder de vloeigrens. Aandraaitorsie en spreiding zijn niet meegenomen.",
    service: "Bedrijf na zetten",
    invalidService: "Geen betrouwbare veiligheidsmarge in bedrijf door vloeien bij montage.",
    resultFVRest: "F_V,rest (na setting)",
    resultFKR: "F_KR (restklemkracht)",
    resultFSmax: "F_S,max (max. boutkracht)",
    resultSigma: "σ_S (boutspanning)",
    resultSF: "Veiligheid tegen vloeien S_F",
    clampFail:
      "F_KR < F_Kerf — vereiste restklemkracht niet gehaald; dit betekent niet automatisch loskomen.",
    separated:
      "F_KR ≤ 0 — grens van loskomen bereikt of overschreden. Boutkracht, spanning en veiligheid in bedrijf niet bepaald: het gesloten-verbindingsmodel is niet geldig. Negatieve F_KR is alleen een rekenkundige balans.",
    unavailable: "Niet bepaald",
    clampCaution: "F_KR net boven F_Kerf (<10% marge) — weinig reserve.",
    clampOk: "F_KR ≥ F_Kerf met voldoende marge — verbinding blijft geklemd.",
    sfFail: "S_F < 1,0 — de bout vloeit onder de maximale bedrijfslast.",
    sfCaution: "S_F tussen 1,0 en 1,2 — krap, controleer belastingaannames.",
    sfOk: "S_F ≥ 1,2 — voldoende marge tegen vloeien bij de berekende bedrijfslast.",
    positive: "Vul een geldig getal groter dan 0 in.",
    nonnegative: "Vul een geldig getal van 0 of groter in.",
    lossError: "Vul een geldig zetverlies in van 0 tot en met voorspankracht F_V.",
    factorError: "Vul een geldige lastfactor van 0 tot en met 1 in.",
    fill: "Vul alle velden geldig in: F_V > 0; 0 ≤ F_Z ≤ F_V; 0 ≤ Φ ≤ 1; F_A en F_Kerf ≥ 0. Alleen eindige waarden.",
    threadSizePlaceholder: "Kies een draadmaat",
    threadSizeError: "Kies een draadmaat uit de lijst om de boutspanning te berekenen.",
    propertyClassPlaceholder: "Kies een sterkteklasse",
    propertyClassError:
      "Kies een sterkteklasse uit de lijst om de veiligheid tegen vloeien te berekenen.",
    chainToFasteners: "Gebruik de bevestigingsmateriaal-tool voor aandraaimoment en A_s/Rp0,2 →",
    copy: (
      size: string,
      cls: string,
      fv: string,
      fz: string,
      phi: string,
      fa: string,
      fkr: string,
      fsmax: string,
      sigma: string,
      sf: string,
    ) =>
      [
        `${size}, klasse ${cls}: F_V=${fv} kN, F_Z=${fz} kN, Φ=${phi}, F_A=${fa} kN`,
        `F_KR = ${fkr} kN, F_S,max = ${fsmax} kN, σ_S = ${sigma} N/mm², S_F = ${sf}`,
      ].join("\n"),
  },
  en: {
    heading: "Bolt load and clamp force — simplified model",
    intro:
      "Estimates residual clamp force and maximum bolt force based on VDI concepts for a concentric, static, axially loaded bolted joint: does the joint stay clamped (F_KR), does the bolt stay below yield (F_Smax)? This is not a complete VDI 2230 verification.",
    inputSection: "Bolt and preload",
    threadSize: "Thread size",
    propertyClass: "Property class",
    preload: "Assembly preload F_V (kN)",
    embedding: "Embedding loss F_Z (kN)",
    loadFactor: "Load factor Φ (0-1)",
    workingLoad: "External working load per bolt F_A (kN)",
    requiredClamp: "Required residual clamp load F_Kerf (kN)",
    resultsSection: "Result",
    assembly: "Assembly before settlement (axial only)",
    assemblyFail:
      "Assembly preload exceeds yield. Settlement cannot undo yielding. Service values are indicative only.",
    assemblyCaution: "Assembly at or near yield. Check tightening torsion and preload scatter.",
    assemblyOk:
      "Axial assembly stress below yield. Tightening torsion and preload scatter are excluded.",
    service: "Service after settlement",
    invalidService: "Service margin is unreliable because yield was exceeded at assembly.",
    resultFVRest: "F_V,rest (after embedding)",
    resultFKR: "F_KR (residual clamp load)",
    resultFSmax: "F_S,max (max. bolt force)",
    resultSigma: "σ_S (bolt stress)",
    resultSF: "Static safety against yield S_F",
    clampFail:
      "F_KR < F_Kerf — required residual clamp load not met; this does not necessarily mean separation.",
    separated:
      "F_KR ≤ 0 — separation threshold reached or exceeded. In-service bolt force, stress and safety are not determined: the closed-joint model is not valid. Negative F_KR is only a calculated balance.",
    unavailable: "Not determined",
    clampCaution: "F_KR just above F_Kerf (<10% margin) — little reserve.",
    clampOk: "F_KR ≥ F_Kerf with adequate margin — joint stays clamped.",
    sfFail: "S_F < 1.0 — the bolt yields under the maximum working load.",
    sfCaution: "S_F between 1.0 and 1.2 — tight, check the load assumptions.",
    sfOk: "S_F ≥ 1.2 — adequate margin against yielding at the calculated service load.",
    positive: "Enter a valid number greater than 0.",
    nonnegative: "Enter a valid number of 0 or greater.",
    lossError: "Enter a valid embedding loss from 0 up to and including preload F_V.",
    factorError: "Enter a valid load factor from 0 up to and including 1.",
    fill: "Enter every field correctly: F_V > 0; 0 ≤ F_Z ≤ F_V; 0 ≤ Φ ≤ 1; F_A and F_Kerf ≥ 0. Finite values only.",
    threadSizePlaceholder: "Choose a thread size",
    threadSizeError: "Choose a thread size from the list to calculate bolt stress.",
    propertyClassPlaceholder: "Choose a property class",
    propertyClassError:
      "Choose a property class from the list to calculate safety against yielding.",
    chainToFasteners: "Use the fasteners tool for tightening torque and A_s/Rp0.2 →",
    copy: (
      size: string,
      cls: string,
      fv: string,
      fz: string,
      phi: string,
      fa: string,
      fkr: string,
      fsmax: string,
      sigma: string,
      sf: string,
    ) =>
      [
        `${size}, class ${cls}: F_V=${fv} kN, F_Z=${fz} kN, Phi=${phi}, F_A=${fa} kN`,
        `F_KR = ${fkr} kN, F_S,max = ${fsmax} kN, sigma_S = ${sigma} N/mm^2, S_F = ${sf}`,
      ].join("\n"),
  },
};

export function BoltedJointCalc() {
  return (
    <SolveFor tool="bolt">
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
  const [size, setSize] = useState(search.get("m") ?? "M10");
  const [classId, setClassId] = useState(search.get("c") ?? "8.8");
  const [fv, setFv] = useState(search.get("fv") ?? "20");
  const [fz, setFz] = useState(search.get("fz") ?? "1");
  const [phi, setPhi] = useState(search.get("phi") ?? "0.25");
  const [fa, setFa] = useState(search.get("fa") ?? "5");
  const [fkreq, setFkreq] = useState(search.get("fkreq") ?? "10");

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("m", size);
    next.set("c", classId);
    next.set("fv", fv);
    next.set("fz", fz);
    next.set("phi", phi);
    next.set("fa", fa);
    next.set("fkreq", fkreq);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, classId, fv, fz, phi, fa, fkreq]);

  const cls = PROPERTY_CLASSES.find((c) => c.id === classId);
  const validSize = THREAD_SIZES.includes(size as ThreadSize);
  const selectedSize = validSize ? (size as ThreadSize) : null;
  const As = selectedSize == null ? null : STRESS_AREA[selectedSize];
  const Rp = cls ? yieldStress(cls) : null;

  const fvVal = parseNum(fv);
  const fzVal = parseNum(fz);
  const phiVal = parseNum(phi);
  const faVal = parseNum(fa);
  const fkreqVal = parseNum(fkreq);

  const numericErrors: Record<string, string> = {};
  if (fvVal == null || fvVal <= 0) numericErrors["fv"] = t.positive;
  if (fzVal == null || fzVal < 0 || (fvVal != null && fzVal > fvVal))
    numericErrors["fz"] = t.lossError;
  if (phiVal == null || phiVal < 0 || phiVal > 1) numericErrors["phi"] = t.factorError;
  if (faVal == null || faVal < 0) numericErrors["fa"] = t.nonnegative;
  if (fkreqVal == null || fkreqVal < 0) numericErrors["fkreq"] = t.nonnegative;
  const numericFieldProps = (key: string) => ({
    "aria-invalid": numericErrors[key] ? true : undefined,
    "aria-describedby": numericErrors[key] ? `bolted-joint-${key}-error` : undefined,
  });

  const result =
    As != null &&
    Rp != null &&
    fvVal != null &&
    fzVal != null &&
    faVal != null &&
    phiVal != null &&
    fkreqVal != null
      ? computeBoltedJoint({
          As,
          Rp,
          FV: fvVal,
          FZ: fzVal,
          phi: phiVal,
          FA: faVal,
          FKreq: fkreqVal,
        })
      : null;

  const cStatus = result && fkreqVal != null ? clampStatus(result.fKR, fkreqVal) : null;
  const sfStatus = result ? boltSafetyStatus(result.safetyFactor) : null;

  const assemblyStatus = result ? boltSafetyStatus(result.assemblySafety) : null;
  const assemblyLine = result
    ? `${t.assembly} · σ = ${numberFor(locale, fmtBoltedJoint, result.sigmaAssembly, 1)} N/mm² · Rp = ${Rp} N/mm² · S = ${numberFor(locale, fmtBoltedJoint, result.assemblySafety)}`
    : "";
  const assemblyMessage =
    assemblyStatus === "fail"
      ? t.assemblyFail
      : assemblyStatus === "caution"
        ? t.assemblyCaution
        : t.assemblyOk;

  const serviceMessage =
    sfStatus === "fail"
      ? t.sfFail
      : assemblyStatus === "fail"
        ? t.invalidService
        : sfStatus === "caution"
          ? t.sfCaution
          : t.sfOk;
  const clampMessage = result?.separated
    ? t.separated
    : cStatus === "fail"
      ? t.clampFail
      : cStatus === "caution"
        ? t.clampCaution
        : assemblyStatus === "fail"
          ? null
          : t.clampOk;

  const copy = useMemo(() => {
    if (!result) return "";
    return [
      assemblyLine,
      assemblyMessage,
      t.service,
      t.copy(
        size,
        classId,
        fv,
        fz,
        phi,
        fa,
        numberFor(locale, fmtBoltedJoint, result.fKR),
        result.fSmax == null ? t.unavailable : numberFor(locale, fmtBoltedJoint, result.fSmax),
        result.sigmaS == null ? t.unavailable : numberFor(locale, fmtBoltedJoint, result.sigmaS, 1),
        result.safetyFactor == null
          ? t.unavailable
          : numberFor(locale, fmtBoltedJoint, result.safetyFactor),
      ),
      `F_Kerf = ${fkreq} kN`,
      ...(clampMessage ? [clampMessage] : []),
      ...(result.separated ? [] : [serviceMessage]),
      metaCopyLine(BOLTED_JOINT_META, locale),
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, size, classId, fv, fz, phi, fa, locale]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <Note>{t.intro}</Note>

        <h3 className="mt-6 font-display text-base font-semibold text-ink">{t.inputSection}</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label={t.threadSize}>
            <SelectInput
              id="bolted-joint-size"
              value={validSize ? size : ""}
              onChange={setSize}
              aria-invalid={!validSize || undefined}
              aria-describedby={!validSize ? "bolted-joint-size-error" : undefined}
            >
              {!validSize && (
                <option value="" disabled>
                  {t.threadSizePlaceholder}
                </option>
              )}
              {THREAD_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.propertyClass}>
            <SelectInput
              id="bolted-joint-class"
              value={cls ? classId : ""}
              onChange={setClassId}
              aria-invalid={!cls || undefined}
              aria-describedby={!cls ? "bolted-joint-class-error" : undefined}
            >
              {!cls && (
                <option value="" disabled>
                  {t.propertyClassPlaceholder}
                </option>
              )}
              {PROPERTY_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t.preload}>
            <NumInput
              {...numericFieldProps("fv")}
              id="bolted-joint-fv"
              value={fv}
              onChange={setFv}
            />
          </Field>
          <Field label={t.embedding}>
            <NumInput
              {...numericFieldProps("fz")}
              id="bolted-joint-fz"
              value={fz}
              onChange={setFz}
            />
          </Field>
          <Field label={t.loadFactor}>
            <NumInput
              {...numericFieldProps("phi")}
              id="bolted-joint-phi"
              value={phi}
              onChange={setPhi}
            />
          </Field>
          <Field label={t.workingLoad}>
            <NumInput
              {...numericFieldProps("fa")}
              id="bolted-joint-fa"
              value={fa}
              onChange={setFa}
            />
          </Field>
          <Field label={t.requiredClamp}>
            <NumInput
              {...numericFieldProps("fkreq")}
              id="bolted-joint-fkreq"
              value={fkreq}
              onChange={setFkreq}
            />
          </Field>
        </div>

        {Object.entries(numericErrors).map(([key, message]) => (
          <p
            key={key}
            id={`bolted-joint-${key}-error`}
            className="mt-5 text-sm text-muted"
            role="status"
          >
            {message}
          </p>
        ))}

        {!validSize && (
          <p id="bolted-joint-size-error" className="mt-5 text-sm text-muted" role="status">
            {t.threadSizeError}
          </p>
        )}

        <h3 className="mt-8 font-display text-base font-semibold text-ink">{t.resultsSection}</h3>
        {!cls && (
          <p id="bolted-joint-class-error" className="mt-5 text-sm text-muted" role="status">
            {t.propertyClassError}
          </p>
        )}
        {!validSize || !cls ? null : !result ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {t.fill}
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm font-medium" data-report-result>
              {assemblyLine}
            </p>
            <p
              role="status"
              data-report-result
              className={`mt-1 text-sm font-medium ${assemblyStatus === "fail" ? "text-danger" : assemblyStatus === "caution" ? "text-warning" : "text-ink"}`}
            >
              {assemblyMessage}
            </p>
            <h4 className="mt-5 font-semibold" data-report-result>
              {t.service}
            </h4>
            {fkreqVal != null && <BoltDrawing size={size} result={result} required={fkreqVal} />}
            <ResultGrid
              items={[
                {
                  label: t.resultFVRest,
                  value: `${numberFor(locale, fmtBoltedJoint, result.fVRest)} kN`,
                },
                {
                  label: t.resultFKR,
                  value: `${numberFor(locale, fmtBoltedJoint, result.fKR)} kN`,
                },
                {
                  label: t.resultFSmax,
                  value:
                    result.fSmax == null
                      ? t.unavailable
                      : `${numberFor(locale, fmtBoltedJoint, result.fSmax)} kN`,
                },
                {
                  label: t.resultSigma,
                  value:
                    result.sigmaS == null
                      ? t.unavailable
                      : `${numberFor(locale, fmtBoltedJoint, result.sigmaS, 1)} N/mm²`,
                },
                {
                  label: t.resultSF,
                  value:
                    result.safetyFactor != null
                      ? numberFor(locale, fmtBoltedJoint, result.safetyFactor)
                      : t.unavailable,
                },
              ]}
            />
            {clampMessage && (
              <p
                className={`mt-3 text-sm font-medium ${cStatus === "fail" ? "text-danger" : cStatus === "caution" ? "text-warning" : "text-success"}`}
                role="status"
                data-report-result
              >
                {clampMessage}
              </p>
            )}
            {!result.separated && (
              <p
                className={`mt-1 text-sm font-medium ${
                  sfStatus === "fail"
                    ? "text-danger"
                    : sfStatus === "caution"
                      ? "text-warning"
                      : assemblyStatus === "fail"
                        ? "text-muted"
                        : "text-success"
                }`}
                role="status"
                data-report-result
              >
                {serviceMessage}
              </p>
            )}
          </>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {result && <CopyResult text={copy} />}
          <CopyLink />
        </div>
        <p className="mt-4 text-sm">
          <Link to="/tools/fasteners" className="text-accent hover:underline">
            {t.chainToFasteners}
          </Link>
        </p>
        <SourceMetaBadge meta={BOLTED_JOINT_META} />
      </CalcPanel>
    </>
  );
}
