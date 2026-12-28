import { numberFor } from "@/lib/i18n/number";
import { parseQty, formatQty } from "@/lib/toolkit/units";
import { nominalDiameter } from "@/lib/calculators/fasteners";
import { BoltSection, SchemaPanel } from "@/components/toolkit/schema";
import { lookupFastener } from "@/lib/toolkit/fastener";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  CLEARANCE_HOLES,
  computeTorque,
  fmtFastener,
  PROPERTY_CLASSES,
  STRESS_AREA,
  THREAD_SIZES,
  WRENCH_SIZES,
} from "@/lib/calculators/fasteners";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  ResultGrid,
  SelectInput,
  SourceLink,
  ValidatedNumField,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

const FASTENER_META: EngineeringSourceMeta = {
  basisType: "heuristic",
  reference:
    "K-factor torque estimate (T = K·F·d) · ISO 273/4014-4017/4762 clearance & wrench reference data",
  status: "estimate",
  checkedDate: "2026-09-17",
  validityRange: { nl: "M3-M24", en: "M3-M24" },
  assumptions: {
    nl: "De moerfactor K hangt af van smering en afwerking. Gebruik meetgegevens of leveranciersinformatie. Aanhaalspreiding, afzonderlijke draad-/kopwrijving, verbindingsstijfheid, settingverlies, scheiding, slip, draadstrippen en vermoeiing worden niet gecontroleerd — dit is een schatting, geen VDI 2230-verbindingsverificatie.",
    en: "The nut factor K depends on lubrication and finish. Use measured or supplier data. Tightening scatter, separate thread/head friction, joint stiffness, embedment loss, separation, slip, thread stripping and fatigue are not checked — this is an estimate, not a VDI 2230 joint verification.",
  },
  verification: {
    nl: "Gebruik een volledige VDI 2230-berekening of de opgegeven aanhaalspecificatie voor kritieke verbindingen.",
    en: "Use a full VDI 2230 calculation or the specified tightening spec for critical joints.",
  },
};

const T = {
  nl: {
    heading: "Doorlaat, sleutelmaat en aandraaimoment",
    intro:
      "T = K · F · d / 1000, met F in N, d in mm en T in N·m. Voor deze schatting nemen we F = 0,75 · Rp0,2 · A_s. Controleer K voor de gekozen smering en afwerking. Gebruik een fractie zoals 0,20. Schatting, geen montagevoorschrift.",
    threadSize: "Draadmaat",
    invalidSize: "Kies een ondersteunde draadmaat om de maten en het aandraaimoment te bepalen.",
    chooseSize: "Kies een draadmaat",
    propertyClass: "Sterkteklasse",
    nutFactor: "Moerfactor K (dimensieloos, 0 < K < 1)",
    holeFine: "Doorlaat fijn",
    holeMedium: "Doorlaat middel",
    holeCoarse: "Doorlaat grof",
    wrenchHex: "Sleutelmaat (zeskant)",
    wrenchSocket: "Sleutelmaat (inbus)",
    torque: "Aandraaimoment T",
    invalidClass: "Kies sterkteklasse 8.8, 10.9 of 12.9 om het aandraaimoment te berekenen.",
    chooseClass: "Kies een sterkteklasse",
    invalidK: "Vul een moerfactor K groter dan 0 in om het aandraaimoment te berekenen.",
    positiveNumber: "Vul een getal groter dan 0 in.",
    smallerNumber: "Vul een kleiner getal in.",
    torquePerSize: (k: string) => `Aandraaimoment per maat (K = ${k})`,
    thSize: "Maat",
    source: "Engineering ToolBox — ISO metric screw threads",
    copy: (
      size: string,
      cls: string,
      fine: number,
      medium: number,
      coarse: number,
      hex: number,
      socket: number,
      torque: string,
      k: string,
    ) =>
      [
        `${size}, klasse ${cls}`,
        `Doorlaat: fijn ${fine} / middel ${medium} / grof ${coarse} mm`,
        `Sleutelmaat: zeskant ${hex} mm, inbus ${socket} mm`,
        `Aandraaimoment T ≈ ${torque} N·m (K=${k})`,
      ].join("\n"),
  },
  en: {
    heading: "Clearance hole, wrench size and tightening torque",
    intro:
      "T = K · F · d / 1000, with F in N, d in mm and T in N·m. This estimate assumes F = 0.75 · Rp0.2 · A_s. Check K for the selected lubrication and finish. Enter a fraction such as 0.20. Estimate only, not a tightening instruction.",
    threadSize: "Thread size",
    invalidSize: "Choose a supported thread size to determine dimensions and tightening torque.",
    chooseSize: "Choose a thread size",
    propertyClass: "Property class",
    nutFactor: "Nut factor K (dimensionless, 0 < K < 1)",
    holeFine: "Clearance fine",
    holeMedium: "Clearance medium",
    holeCoarse: "Clearance coarse",
    wrenchHex: "Wrench size (hex)",
    wrenchSocket: "Wrench size (hex socket)",
    torque: "Tightening torque T",
    invalidClass: "Choose property class 8.8, 10.9 or 12.9 to calculate tightening torque.",
    chooseClass: "Choose a property class",
    invalidK: "Enter a nut factor K greater than 0 to calculate tightening torque.",
    positiveNumber: "Enter a number greater than 0.",
    smallerNumber: "Enter a smaller number.",
    torquePerSize: (k: string) => `Tightening torque per size (K = ${k})`,
    thSize: "Size",
    source: "Engineering ToolBox — ISO metric screw threads",
    copy: (
      size: string,
      cls: string,
      fine: number,
      medium: number,
      coarse: number,
      hex: number,
      socket: number,
      torque: string,
      k: string,
    ) =>
      [
        `${size}, class ${cls}`,
        `Clearance: fine ${fine} / medium ${medium} / coarse ${coarse} mm`,
        `Wrench size: hex ${hex} mm, hex socket ${socket} mm`,
        `Tightening torque T ≈ ${torque} N·m (K=${k})`,
      ].join("\n"),
  },
};

export function FastenersCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const [search] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [size, setSize] = useState(search.get("m") ?? "M8");
  const [classId, setClassId] = useState(search.get("c") ?? "8.8");
  const [k, setK] = useState(search.get("k") ?? "0.2");

  const [mode, setMode] = useState(
    search.get("mode") ?? (search.has("rev0") ? "preload" : "torque"),
  );
  const inverse = mode === "preload";
  const [rawTorque, setRawTorque] = useState(search.get("rev0") ?? "");
  const [rawMin, setRawMin] = useState(search.get("kMin") ?? "");
  const [rawMax, setRawMax] = useState(search.get("kMax") ?? "");

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("m", size);
    next.set("c", classId);
    next.set("k", k);
    if (inverse || search.has("mode")) next.set("mode", mode);
    if (rawTorque || search.has("rev0")) next.set("rev0", rawTorque);
    if (rawMin || search.has("kMin")) next.set("kMin", rawMin);
    if (rawMax || search.has("kMax")) next.set("kMax", rawMax);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, classId, k, mode, rawTorque, rawMin, rawMax]);

  const cls = PROPERTY_CLASSES.find((c) => c.id === classId);
  const supportedSize = THREAD_SIZES.find((s) => s === size);
  const parsedK = parseQty(k);
  const tr = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const withRange = rawMin !== "" || rawMax !== "";
  const torque = parseQty(rawTorque);
  const minK = parseQty(rawMin);
  const maxK = parseQty(rawMax);
  const kRangeError = tr(
    "Deze schatting vereist K < 1. Gebruik een fractie, geen procenten.",
    "This estimate requires K < 1. Enter a fraction, not a percentage.",
  );
  const minError = !withRange
    ? undefined
    : !minK || minK < 0
      ? t.positiveNumber
      : minK >= 1
        ? kRangeError
        : parsedK && minK > parsedK
          ? tr("K min moet ≤ K zijn.", "K min must be ≤ K.")
          : undefined;
  const maxError = !withRange
    ? undefined
    : !maxK || maxK < 0
      ? t.positiveNumber
      : maxK >= 1
        ? kRangeError
        : parsedK && maxK < parsedK
          ? tr("K max moet ≥ K zijn.", "K max must be ≥ K.")
          : undefined;
  const torqueError =
    torque == null || torque < 0
      ? tr("Vul een moment van 0 N·m of meer in.", "Enter a torque of 0 N·m or more.")
      : undefined;
  const kProducesFiniteResults =
    parsedK != null &&
    parsedK > 0 &&
    THREAD_SIZES.every((threadSize) =>
      PROPERTY_CLASSES.every((propertyClass) =>
        Number.isFinite(computeTorque(threadSize, propertyClass, parsedK).torque),
      ),
    );
  const kError =
    parsedK == null || parsedK <= 0
      ? t.positiveNumber
      : !kProducesFiniteResults
        ? t.smallerNumber
        : parsedK >= 1
          ? kRangeError
          : undefined;
  const kVal = kProducesFiniteResults && parsedK < 1 ? parsedK : null;
  const torqueResult =
    kVal != null && cls && supportedSize ? computeTorque(supportedSize, cls, kVal) : null;
  const hole = supportedSize ? CLEARANCE_HOLES[supportedSize] : null;
  const wrench = supportedSize ? WRENCH_SIZES[supportedSize] : null;

  const preloadLabel = tr("Voorspanning F", "Preload F");
  const uncertainty = tr(
    "Alleen de invloed van K is meegenomen. De voorspanning is niet gegarandeerd.",
    "Only variation in K is considered. Preload is not guaranteed.",
  );
  const estimate = (() => {
    if (
      !inverse ||
      !torqueResult ||
      !supportedSize ||
      !kVal ||
      torque == null ||
      torqueError ||
      minError ||
      maxError
    )
      return null;
    const d = nominalDiameter(supportedSize);
    const force = (factor: number) => (1000 * torque) / (d * factor);
    const central = force(kVal);
    // At fixed torque the smallest nut factor yields the largest preload.
    const low = force(maxK ?? kVal);
    const high = force(minK ?? kVal);
    if (![low, central, high].every((v) => Number.isFinite(v) && (torque === 0 || v > 0)))
      return null;
    const fmt = (v: number) => formatQty(Number(v.toPrecision(6)), locale);
    const items = [{ label: preloadLabel, value: "≈ " + fmt(central) + " N" }];
    if (withRange)
      items.push({
        label: tr("Bereik bij gekozen K-grenzen", "Range for selected K limits"),
        value: fmt(low) + " – " + fmt(high) + " N",
      });
    const warning =
      high >= torqueResult.As * torqueResult.Rp
        ? tr(
            "De hoogste schatting bereikt of overschrijdt de nominale vloeikracht. Controleer de verbinding.",
            "The highest estimate reaches or exceeds the nominal yield load. Check the joint.",
          )
        : "";
    const text = [
      size + ", " + t.propertyClass + " " + classId,
      "T = " + formatQty(torque, locale) + " N·m, K = " + formatQty(kVal, locale),
      ...(minK && maxK
        ? ["K min = " + formatQty(minK, locale) + ", K max = " + formatQty(maxK, locale)]
        : []),
      ...items.map((item) => item.label + " " + item.value),
      uncertainty,
      warning,
      metaCopyLine(FASTENER_META, locale),
    ]
      .filter(Boolean)
      .join("\n");
    return { items, warning, text };
  })();

  const forwardCopy = useMemo(() => {
    if (!torqueResult || !hole || !wrench) return "";
    return [
      t.copy(
        size,
        classId,
        hole.fine,
        hole.medium,
        hole.coarse,
        wrench.hex,
        wrench.socket,
        numberFor(locale, fmtFastener, torqueResult.torque),
        Number.isFinite(kVal) ? String(kVal) : "—",
      ),
      metaCopyLine(FASTENER_META, locale),
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [torqueResult, size, classId, hole, wrench, kVal, locale]);

  const copy = inverse ? estimate?.text : forwardCopy;
  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {inverse
            ? tr("Voorspanning uit aandraaimoment", "Preload from tightening torque")
            : t.heading}
        </h2>
        <div
          className="my-4 flex flex-wrap gap-2"
          role="group"
          aria-label={tr("Wat wil je berekenen?", "What do you want to calculate?")}
        >
          {(["torque", "preload"] as const).map((mode) => (
            <button
              type="button"
              key={mode}
              aria-pressed={inverse === (mode === "preload")}
              className="rounded-md border border-border-strong px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:text-accent"
              onClick={() => setMode(mode)}
            >
              {mode === "preload"
                ? tr("Voorspanning berekenen", "Calculate preload")
                : tr("Aandraaimoment berekenen", "Calculate torque")}
            </button>
          ))}
        </div>
        <Note>
          {inverse
            ? tr(
                "F = 1000 · T / (K · d), met T in N·m en d in mm. De sterkteklasse dient hier alleen om te waarschuwen voor vloeien.",
                "F = 1000 · T / (K · d), with T in N·m and d in mm. The property class is used only to warn about yielding.",
              )
            : t.intro}
        </Note>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Field label={t.threadSize}>
            <SelectInput
              id="fastener-size"
              value={supportedSize ?? ""}
              onChange={setSize}
              aria-invalid={!supportedSize || undefined}
              aria-describedby={!supportedSize ? "fastener-size-error" : undefined}
            >
              {!supportedSize && (
                <option value="" disabled>
                  {t.chooseSize}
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
              id="fastener-class"
              value={cls ? classId : ""}
              onChange={setClassId}
              aria-invalid={!cls || undefined}
              aria-describedby={!cls ? "fastener-class-error" : undefined}
            >
              {!cls && (
                <option value="" disabled>
                  {t.chooseClass}
                </option>
              )}
              {PROPERTY_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </SelectInput>
          </Field>
          <ValidatedNumField
            label={t.nutFactor}
            id="fastener-k"
            validateInitially={search.has("k")}
            value={k}
            onChange={setK}
            error={kError}
          />
        </div>

        {inverse && (
          <>
            <Note>
              {tr(
                "Vul voor een bereik beide K-grenzen in op basis van metingen of leveranciersgegevens. Laat ze anders leeg.",
                "For a range, enter both K limits based on measurements or supplier data. Otherwise leave both blank.",
              )}
            </Note>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <ValidatedNumField
                id="fastener-torque"
                label={t.torque + " (N·m)"}
                value={rawTorque}
                onChange={setRawTorque}
                error={torqueError}
                validateInitially={search.has("rev0")}
              />
              <ValidatedNumField
                id="fastener-min"
                label="K min"
                value={rawMin}
                onChange={setRawMin}
                error={minError}
                validationVisible
              />
              <ValidatedNumField
                id="fastener-max"
                label="K max"
                value={rawMax}
                onChange={setRawMax}
                error={maxError}
                validationVisible
              />
            </div>
            {estimate ? (
              <>
                <ResultGrid items={estimate.items} />
                <Note>{uncertainty}</Note>
                {estimate.warning && (
                  <p role="alert" className="mt-3 text-danger">
                    {estimate.warning}
                  </p>
                )}
              </>
            ) : (
              torqueResult &&
              !torqueError &&
              !minError &&
              !maxError && (
                <p role="alert">
                  {tr("Resultaat buiten rekenbereik.", "Result outside numeric range.")}
                </p>
              )
            )}
          </>
        )}

        {hole && wrench && (
          <ResultGrid
            items={
              [
                { label: t.holeFine, value: `Ø${hole.fine} mm` },
                { label: t.holeMedium, value: `Ø${hole.medium} mm` },
                { label: t.holeCoarse, value: `Ø${hole.coarse} mm` },
                { label: t.wrenchHex, value: `${wrench.hex} mm` },
                { label: t.wrenchSocket, value: `${wrench.socket} mm` },
                !inverse && torqueResult
                  ? {
                      label: t.torque,
                      value: `≈ ${numberFor(locale, fmtFastener, torqueResult.torque)} N·m`,
                    }
                  : null,
              ].filter(Boolean) as { label: string; value: string }[]
            }
          />
        )}
        {!supportedSize && (
          <p id="fastener-size-error" className="mt-3 text-sm text-muted" role="status">
            {inverse ? t.chooseSize : t.invalidSize}
          </p>
        )}
        {(!cls || kVal == null) && (
          <p
            id={!cls ? "fastener-class-error" : undefined}
            className="mt-3 text-sm text-muted"
            role="status"
          >
            {inverse
              ? !cls
                ? t.chooseClass
                : kError
              : !cls
                ? t.invalidClass
                : kError === t.smallerNumber
                  ? t.smallerNumber
                  : kError === kRangeError
                    ? kError
                    : t.invalidK}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {copy ? <CopyResult text={copy} /> : null}
          <CopyLink />
        </div>
        <SourceMetaBadge meta={FASTENER_META} />
      </CalcPanel>
      {hole && (
        <SchemaPanel
          caption={
            locale === "en"
              ? "Technical diagram · dimensions in mm · schematic, not to scale"
              : "Technisch schema · maten in mm · schematisch, niet op schaal"
          }
        >
          <BoltSection row={lookupFastener(Number(size.slice(1)))} hole={hole.medium} />
        </SchemaPanel>
      )}

      {!inverse && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {t.torquePerSize(kVal == null ? "—" : String(kVal))}
          </h2>
          <div className="table-scroll mt-4" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thSize}</th>
                  <th>A_s (mm²)</th>
                  {PROPERTY_CLASSES.map((c) => (
                    <th key={c.id}>{c.id}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {THREAD_SIZES.map((s) => (
                  <tr key={s} className={s === size ? "is-active" : ""}>
                    <th scope="row" className="normal-case">
                      {s}
                    </th>
                    <td>{STRESS_AREA[s]}</td>
                    {PROPERTY_CLASSES.map((c) => (
                      <td key={c.id}>
                        {kVal != null
                          ? numberFor(locale, fmtFastener, computeTorque(s, c, kVal).torque)
                          : "—"}{" "}
                        N·m
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SourceLink href="https://www.engineeringtoolbox.com/iso-metric-screw-thread-d_777.html">
            {t.source}
          </SourceLink>
        </section>
      )}
    </>
  );
}
