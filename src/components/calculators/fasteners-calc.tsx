import { numberFor } from "@/lib/i18n/number";
import { ReverseCheck } from "@/components/toolkit/reverse-check";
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
  parseNum,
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
    nl: "K≈0,2 nominale moerfactor voor niet-gesmeerde bevestigers; werkelijke K varieert 0,10-0,20 met smering/afwerking. Aanhaalspreiding, afzonderlijke draad-/kopwrijving, verbindingsstijfheid, settingverlies, scheiding, slip, draadstrippen en vermoeiing worden niet gecontroleerd — dit is een aandraaimoment-schatting, geen VDI 2230-verbindingsverificatie.",
    en: "K≈0.2 nominal nut factor for non-lubricated fasteners; actual K varies 0.10-0.20 with lubrication/finish. Tightening scatter, separate thread/head friction, joint stiffness, embedment loss, separation, slip, thread stripping and fatigue are not checked — this is a torque estimate, not a VDI 2230 joint verification.",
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
      "T = K · F · d, met F = 0,75 · Rp0,2 · A_s (ISO 898-1). K ≈ 0,2 is de gangbare moerfactor voor niet-gesmeerde bevestigers — een SCHATTING, zie hieronder voor de aannames.",
    threadSize: "Draadmaat",
    invalidSize: "Kies een ondersteunde draadmaat om de maten en het aandraaimoment te bepalen.",
    chooseSize: "Kies een draadmaat",
    propertyClass: "Sterkteklasse",
    nutFactor: "Moerfactor K",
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
      "T = K · F · d, with F = 0.75 · Rp0.2 · A_s (ISO 898-1). K ≈ 0.2 is the common nut factor for non-lubricated fasteners — an ESTIMATE, see below for the assumptions.",
    threadSize: "Thread size",
    invalidSize: "Choose a supported thread size to determine dimensions and tightening torque.",
    chooseSize: "Choose a thread size",
    propertyClass: "Property class",
    nutFactor: "Nut factor K",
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

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("m", size);
    next.set("c", classId);
    next.set("k", k);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, classId, k]);

  const cls = PROPERTY_CLASSES.find((c) => c.id === classId);
  const supportedSize = THREAD_SIZES.find((s) => s === size);
  const parsedK = parseNum(k);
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
        : undefined;
  const kVal = kProducesFiniteResults ? parsedK : null;
  const torqueResult =
    kVal != null && cls && supportedSize ? computeTorque(supportedSize, cls, kVal) : null;
  const hole = supportedSize ? CLEARANCE_HOLES[supportedSize] : null;
  const wrench = supportedSize ? WRENCH_SIZES[supportedSize] : null;

  const copy = useMemo(() => {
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

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h2>
        <Note>{t.intro}</Note>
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

        {hole && wrench && (
          <ResultGrid
            items={
              [
                { label: t.holeFine, value: `Ø${hole.fine} mm` },
                { label: t.holeMedium, value: `Ø${hole.medium} mm` },
                { label: t.holeCoarse, value: `Ø${hole.coarse} mm` },
                { label: t.wrenchHex, value: `${wrench.hex} mm` },
                { label: t.wrenchSocket, value: `${wrench.socket} mm` },
                torqueResult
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
            {t.invalidSize}
          </p>
        )}
        {(!cls || kVal == null) && (
          <p
            id={!cls ? "fastener-class-error" : undefined}
            className="mt-3 text-sm text-muted"
            role="status"
          >
            {!cls ? t.invalidClass : kError === t.smallerNumber ? t.smallerNumber : t.invalidK}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {copy ? <CopyResult text={copy} /> : null}
          <CopyLink />
        </div>
        <SourceMetaBadge meta={FASTENER_META} />
        <ReverseCheck
          title={
            locale === "nl"
              ? "Voorspanning schatten uit moment en gekozen K"
              : "Estimate preload from torque and selected K"
          }
          labels={["T (N·m)"]}
          evaluate={([torque]) => {
            if (!supportedSize || !kVal || !torqueResult || torque < 0) return [];
            const force = (1000 * torque) / (kVal * nominalDiameter(supportedSize));
            if (!Number.isFinite(force)) return [];
            return [
              "F ≈ " + force.toLocaleString(locale, { maximumSignificantDigits: 6 }) + " N",
              locale === "nl"
                ? "Sterk afhankelijk van wrijving. Geen gegarandeerde voorspanning."
                : "Highly friction dependent. Preload is not guaranteed.",
              ...(force > torqueResult.As * torqueResult.Rp
                ? [locale === "nl" ? "Boven de nominale vloeigrens." : "Above nominal yield."]
                : []),
            ];
          }}
        />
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
    </>
  );
}
