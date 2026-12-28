import { solvedInput } from "@/lib/calculators/solved-input";
import { SolveFor } from "@/components/calculators/solve-for";
import { CalculationVisual } from "./calculation-visual";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  driveOperatingPoint,
  driveQueryNumber,
  driveResult,
  ratioResult,
  transmissionPower,
  forceResult,
  type DriveTarget,
  type Values,
} from "@/lib/calculators/drive";
import { tx, useLocale, type Locale } from "@/lib/i18n/locale";

type Bilingual = Record<Locale, string>;
type FieldDef = [Bilingual, Bilingual, string];

const RPM: Bilingual = { nl: "omw/min", en: "rpm" };
const SAME = (s: string): Bilingual => ({ nl: s, en: s });

const definitions: Record<string, Record<string, FieldDef>> = {
  drive: {
    power: [{ nl: "Vermogen", en: "Power" }, SAME("kW"), "0.75"],
    speed: [{ nl: "Toerental", en: "Speed" }, RPM, "1500"],
    torque: [{ nl: "Koppel", en: "Torque" }, SAME("N·m"), "4.775"],
  },
  ratio: {
    speed: [{ nl: "Ingaand toerental", en: "Input speed" }, RPM, "1500"],
    torque: [{ nl: "Ingaand koppel", en: "Input torque" }, SAME("N·m"), "8"],
    ratio: [{ nl: "Verhouding i = n₁ / n₂", en: "Ratio i = n₁ / n₂" }, SAME("—"), "10"],
    efficiency: [{ nl: "Rendement", en: "Efficiency" }, SAME("%"), "92"],
  },
  force: {
    pressure: [{ nl: "Overdruk", en: "Gauge pressure" }, SAME("bar"), "6"],
    diameter: [{ nl: "Zuigerdiameter", en: "Piston diameter" }, SAME("mm"), "50"],
    rod: [{ nl: "Stangdiameter", en: "Rod diameter" }, SAME("mm"), "20"],
    efficiency: [
      { nl: "Krachtfactor na verliezen", en: "Force factor after losses" },
      SAME("%"),
      "90",
    ],
  },
};
const titles: Record<string, Record<Locale, string>> = {
  drive: { nl: "Koppel, vermogen & toerental", en: "Torque, power & speed" },
  ratio: { nl: "Overbrengingsverhouding", en: "Transmission ratio" },
  force: { nl: "Kracht bij een gegeven cilinder", en: "Force for a given cylinder" },
};
const format = (n: number, locale: Locale) =>
  n.toLocaleString(locale === "en" ? "en-GB" : "nl-NL", {
    maximumFractionDigits: Math.abs(n) > 0 && Math.abs(n) < 0.001 ? 9 : 3,
  });
export function QuickDrive(props: { compact?: boolean; kind?: string }) {
  return props.kind === "ratio" && !props.compact ? (
    <SolveFor tool="ratio">
      <ForwardDrive {...props} />
    </SolveFor>
  ) : (
    <ForwardDrive {...props} />
  );
}

function ForwardDrive({ compact = false, kind = "drive" }: { compact?: boolean; kind?: string }) {
  const { locale } = useLocale();
  const [search, setSearch] = useSearchParams();
  const fields = definitions[kind];
  const initial = () =>
    Object.fromEntries(
      Object.entries(fields).map(([k, f]) => [
        k,
        !compact && kind === "ratio"
          ? (search.get(k) ?? f[2])
          : !compact && kind === "drive"
            ? (search.get(k === "speed" ? "n" : k[0]) ?? f[2])
            : f[2],
      ]),
    );
  const defaults = (): Values =>
    Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f[2]]));
  const [v, setV] = useState<Values>(initial);
  const initialTarget = search.get("mode");
  const [target, setTarget] = useState<DriveTarget>(
    !compact && kind === "drive" && ["torque", "power", "speed"].includes(initialTarget ?? "")
      ? (initialTarget as DriveTarget)
      : "torque",
  );
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (compact) return;
    if (kind === "ratio") {
      const next = new URLSearchParams(search);
      for (const [key, value] of Object.entries(v)) next.set(key, value);
      setSearch(next, { replace: true, preventScrollReset: true });
      return;
    }
    if (kind !== "drive") return;
    const next = new URLSearchParams(search);
    next.set("mode", target);
    next.set("p", v.power);
    next.set("n", v.speed);
    next.set("t", v.torque);
    setSearch(next, { replace: true });
    // Only calculation state drives the URL; reacting to `search` would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact, kind, target, v]);
  let error = "";
  let outputTorque: number | undefined;
  let results: [string, number, string][] = [];
  try {
    if (kind === "drive") {
      const labels: Record<string, [Bilingual, Bilingual]> = {
        torque: [{ nl: "Beschikbaar koppel", en: "Available torque" }, SAME("N·m")],
        power: [{ nl: "Mechanisch vermogen", en: "Mechanical power" }, SAME("kW")],
        speed: [{ nl: "Toerental", en: "Speed" }, RPM],
      };
      results = [[labels[target][0][locale], driveResult(target, v), labels[target][1][locale]]];
    } else if (kind === "ratio") {
      const r = ratioResult(v);
      const power = transmissionPower(v);
      outputTorque = r.torque;
      results = [
        [tx(locale, "Uitgaand toerental", "Output speed"), r.speed, RPM[locale]],
        [tx(locale, "Uitgaand koppel", "Output torque"), r.torque, "N·m"],
        [tx(locale, "Ingaand vermogen", "Input power"), power.input * 1000, "W"],
        [tx(locale, "Uitgaand vermogen", "Output power"), power.output * 1000, "W"],
        [tx(locale, "Vermogensverlies", "Power loss"), power.loss * 1000, "W"],
      ];
    } else {
      const r = forceResult(v);
      results = [
        [tx(locale, "Uitgaande kracht", "Extend force"), r.extend, "N"],
        [tx(locale, "Ingaande kracht", "Retract force"), r.retract, "N"],
      ];
    }
    if (results.some((r) => !Number.isFinite(r[1]) || Math.abs(r[1]) > 1e15))
      throw Error(
        tx(
          locale,
          "Het resultaat is buiten het rekenbereik. Controleer de invoer.",
          "The result is outside the calculation range. Check the input.",
        ),
      );
  } catch (e) {
    error =
      kind === "ratio"
        ? tx(
            locale,
            "Controleer de invoer. Gebruik i > 0, 0 < η ≤ 100% en niet-negatieve ingaande waarden.",
            "Check the inputs. Use i > 0, 0 < η ≤ 100% and non-negative input speed and torque.",
          )
        : (e as Error).message;
  }
  let operatingPoint: ReturnType<typeof driveOperatingPoint> | null = null;
  if (kind === "drive" && !error) {
    try {
      operatingPoint = driveOperatingPoint(target, v);
    } catch {
      operatingPoint = null;
    }
  }
  const canCheckCombined =
    operatingPoint && operatingPoint.torqueNm >= 1e-12 && operatingPoint.torqueNm <= 1e12;
  const formula =
    kind === "drive"
      ? "P = T · 2πn / 60000"
      : kind === "ratio"
        ? "n₂ = n₁ / i · T₂ = T₁ · i · η · P₁ = 2πn₁T₁/60 [W] · P₂ = ηP₁"
        : "Fuit = p · πD² / 4 · η; Fin = p · π(D² − d²) / 4 · η";
  return (
    <div className={"calculator " + (compact ? "compact" : "")}>
      <h2>{titles[kind][locale]}</h2>
      {kind === "drive" ? (
        <div
          className="calc-tabs"
          role="group"
          aria-label={tx(locale, "Te berekenen grootheid", "Quantity to calculate")}
        >
          {(
            [
              ["torque", tx(locale, "Koppel", "Torque")],
              ["power", tx(locale, "Vermogen", "Power")],
              ["speed", tx(locale, "Toerental", "Speed")],
            ] as [DriveTarget, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              aria-pressed={target === id}
              onClick={() => {
                if (id !== target) {
                  // The previous result becomes an input. Never substitute a stale example.
                  const raw = error ? "" : solvedInput(results[0][1], v[target], locale);
                  setV({ ...v, [target]: raw });
                  setTarget(id);
                }
                setStatus("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="fields">
        {Object.entries(fields)
          .filter(([key]) => kind !== "drive" || key !== target)
          .map(([key, [label, unit]]) => (
            <label className="field" key={key}>
              {label[locale]}
              <div className="input-unit">
                <input
                  id={kind === "drive" ? `drive-${key}` : undefined}
                  inputMode="decimal"
                  value={v[key]}
                  aria-invalid={!!error}
                  onChange={(e) => {
                    setV({ ...v, [key]: e.target.value });
                    setStatus("");
                  }}
                />
                <span>{unit[locale]}</span>
              </div>
            </label>
          ))}
      </div>
      {error ? (
        <p className="calc-error" role="alert">
          {error}
        </p>
      ) : (
        <div className="result" aria-live="polite">
          {results.map(([label, n, unit]) => (
            <div key={label}>
              <span className="result-label">{label}</span>
              <div className="result-number">
                {format(n, locale)} <span>{unit}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {!compact && !error ? <CalculationVisual kind={kind} values={v} /> : null}
      {!compact && !error && outputTorque != null && outputTorque > 0 && (
        <div className="mt-5 rounded-md border border-border-strong bg-bg p-4">
          <Link
            className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent"
            to={
              "/calculators/shaft-diameter?" +
              new URLSearchParams({ t: String(outputTorque), tau: "" })
            }
          >
            {tx(locale, "Dimensioneer de massieve uitgaande as", "Size the solid output shaft")} →
          </Link>
          <p className="text-sm leading-relaxed text-muted">
            {tx(
              locale,
              "Alleen het stationaire uitgaande koppel gaat mee. Controleer de piekbelasting en kies een toelaatbare schuifspanning voor het materiaal en de toepassing.",
              "Only steady output torque carries over. Check peak loading and choose an allowable shear stress for the material and application.",
            )}
          </p>
        </div>
      )}
      {!compact && kind === "drive" && operatingPoint && operatingPoint.torqueNm > 0 ? (
        <section className="mt-5 rounded-md border border-border-strong bg-bg p-4">
          <h3 className="font-display text-base font-semibold text-ink">
            {tx(locale, "Volgende ontwerpstap", "Next design step")}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {tx(
              locale,
              "Gebruik het berekende stationaire askoppel als invoer voor een eerste torsiecontrole. Kies daar zelf een onderbouwde toelaatbare schuifspanning voor het materiaal en de toepassing. De as-tool controleert geen buiging, vermoeiing, spiebanen of piekbelasting.",
              "Use the calculated steady-state shaft torque as input for a first torsion check. There, choose a justified allowable shear stress for the material and application. The shaft tool does not check bending, fatigue, keyways or peak load.",
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              className="inline-flex min-h-11 items-center rounded-md border border-border-strong px-3 text-sm font-medium text-ink hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              to={`/calculators/shaft-diameter?t=${encodeURIComponent(driveQueryNumber(operatingPoint.torqueNm))}&tau=`}
            >
              {tx(locale, "Controleer asdiameter", "Check shaft diameter")} →
            </Link>
            {canCheckCombined && (
              <Link
                className="inline-flex min-h-11 items-center rounded-md border border-border-strong px-3 text-sm font-medium text-ink hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                to={
                  "/calculators/combined-shaft?" +
                  new URLSearchParams({
                    mode: "stress",
                    torque: String(operatingPoint.torqueNm),
                    bending: "",
                    diameter: "",
                  })
                }
              >
                {tx(locale, "Buiging en torsie controleren", "Check bending and torsion")} →
              </Link>
            )}
            <Link
              className="inline-flex min-h-11 items-center rounded-md border border-border-strong px-3 text-sm font-medium text-ink hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              to="/calculators/motor-specification"
            >
              {tx(locale, "Dimensioneer vanuit toepassing", "Size from application")} →
            </Link>
          </div>
          {canCheckCombined && (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {tx(
                locale,
                "Bij buiging en torsie gaat alleen het stationaire koppel mee. Controleer het piekkoppel en vul buigmoment en diameter in voor dezelfde doorsnede.",
                "Only steady torque carries over to the combined check. Verify peak torque and enter bending moment and diameter at the same section.",
              )}
            </p>
          )}
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {tx(
              locale,
              "Motordimensionering opent zonder overgenomen waarden: daarvoor zijn massa, lineaire snelheid en trommeldiameter nodig; P, n en T alleen bepalen geen motorselectie.",
              "Motor sizing opens without transferred values: it needs mass, linear speed and drum diameter; P, n and T alone do not determine a motor selection.",
            )}
          </p>
        </section>
      ) : null}
      <div className="calc-actions">
        <button
          onClick={() => {
            setV(defaults());
            setTarget("torque");
            setStatus("");
          }}
        >
          ↺ {tx(locale, "Reset", "Reset")}
        </button>
        <button
          className="copy"
          disabled={!!error}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                [
                  titles[kind][locale],
                  ...Object.entries(v)
                    .filter(([k]) => kind !== "drive" || k !== target)
                    .map(([k, n]) => `${fields[k][0][locale]}: ${n} ${fields[k][1][locale]}`),
                  ...results.map(([l, n, u]) => `${l}: ${format(n, locale)} ${u}`),
                  formula,
                ].join("\n"),
              );
              setStatus(tx(locale, "Gekopieerd", "Copied"));
            } catch {
              setStatus(
                tx(
                  locale,
                  "Kopiëren niet toegestaan. Selecteer het resultaat om handmatig te kopiëren.",
                  "Copying isn't allowed. Select the result to copy it manually.",
                ),
              );
            }
          }}
        >
          {tx(locale, "Kopieer resultaat", "Copy result")} ⧉
        </button>
        {!compact && (kind === "drive" || kind === "ratio") ? (
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setStatus(tx(locale, "Link gekopieerd", "Link copied"));
              } catch {
                setStatus(
                  tx(
                    locale,
                    "Kopiëren niet toegestaan. Kopieer de URL handmatig uit de adresbalk.",
                    "Copying isn't allowed. Copy the URL manually from the address bar.",
                  ),
                );
              }
            }}
          >
            {tx(locale, "Kopieer link", "Copy link")} ⧉
          </button>
        ) : null}
        <span className="copy-status" role="status">
          {status}
        </span>
      </div>
      <details className="formula" open={!compact}>
        <summary>
          {tx(locale, "Formule & aannames", "Formula & assumptions")} <span>+</span>
        </summary>
        <code>{formula}</code>
        <p>
          {kind === "drive"
            ? tx(
                locale,
                "P in kW, T in N·m, n in omw/min. Stationair mechanisch asvermogen; geen elektrisch opgenomen vermogen, versnelling of motorselectie.",
                "P in kW, T in N·m, n in rpm. Steady-state mechanical shaft power; no electrical input power, acceleration or motor selection.",
              )
            : kind === "ratio"
              ? tx(
                  locale,
                  "i = n₁/n₂. i > 1 is een reductie. η = rendement/100. Constant rendement, energiestroom van ingang naar uitgang. Geen piekbelasting of terugaandrijving.",
                  "i = n₁/n₂. i > 1 is a reduction. η = efficiency/100. Constant efficiency, energy flow from input to output. No peak load or back-driving.",
                )
              : tx(
                  locale,
                  "p in N/mm² = bar × 0,1. D en d in mm. Ontluchtende zijde op atmosferische druk. Krachtfactor is een gekozen verliesfactor; geen knik-, snelheid- of dynamische controle.",
                  "p in N/mm² = bar × 0.1. D and d in mm. Vented side at atmospheric pressure. Force factor is a chosen loss factor; no buckling, speed or dynamic check.",
                )}
        </p>
      </details>
    </div>
  );
}
export function DrivePowerCalc() {
  return <QuickDrive />;
}
export function TransmissionCalc() {
  return <QuickDrive kind="ratio" />;
}
