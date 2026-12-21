import { numberFor } from "@/lib/i18n/number";
import { SolveFor } from "@/components/calculators/solve-for";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useSearch } from "@/lib/reference-router";
import { driveQueryNumber } from "@/lib/calculators/drive";
import {
  DUTY_DEFAULT_MU,
  FAMILY_HINT,
  FAMILY_HINT_EN,
  IEC_KW,
  copyLine,
  fmtDotComma,
  fmtKw,
  sizeMotor,
  toMetersPerSecond,
  type Duty,
  type SpeedUnit,
} from "@/lib/toolkit/motor";
import { fmtNl } from "@/lib/utils";
import { tx, useLocale } from "@/lib/i18n/locale";
import {
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  NumInput,
  ValidatedNumField,
  ResultGrid,
  SelectInput,
} from "./calc-ui";

function parseNum(raw: string): number | null {
  const t = raw.trim().replace(",", ".");
  if (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function fmtInput(n: number) {
  const s = n.toFixed(4).replace(/\.?0+$/, "");
  return s.replace(".", ",");
}

export function MotorCalc() {
  return (
    <SolveFor tool="motor">
      <Forward />
    </SolveFor>
  );
}

function Forward() {
  const { locale } = useLocale();
  const search = useSearch({ from: "/toolkit/motorspecificatie" });
  const [rawSearch] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [speed, setSpeed] = useState(search.speed ?? "30");
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>((search.unit as SpeedUnit) ?? "m/min");
  const [diameterMm, setDiameterMm] = useState(search.d ?? "100");
  const [mass, setMass] = useState(search.mass ?? "500");
  const [duty, setDuty] = useState<Duty>((search.duty as Duty) ?? "rollenbaan");
  const [mu, setMu] = useState(search.mu ?? "0,03");
  const [alpha, setAlpha] = useState(search.alpha ?? "0");
  const [eta, setEta] = useState(search.eta ?? "0,85");
  const [fb, setFb] = useState(search.fb ?? "1,2");
  const [accel, setAccel] = useState(search.a ?? "0");
  const [rollerMass, setRollerMass] = useState(search.rm ?? "");
  const [initialEtaInvalid] = useState(() => {
    const restored = search.eta;
    const value = restored === undefined ? null : parseNum(restored);
    return restored !== undefined && (value == null || value <= 0 || value > 1);
  });

  const [initialFbInvalid] = useState(() => {
    const restored = search.fb;
    const value = restored === undefined ? null : parseNum(restored);
    return restored !== undefined && (value == null || value < 1);
  });

  useEffect(() => {
    const next = new URLSearchParams(rawSearch);
    const set = (key: string, value: string) =>
      value === "" ? next.delete(key) : next.set(key, value);
    next.set("speed", speed);
    next.set("unit", speedUnit);
    next.set("d", diameterMm);
    next.set("mass", mass);
    next.set("duty", duty);
    next.set("mu", mu);
    // Unlike optional fields, an explicitly blank incline angle is invalid
    // shared state and must remain distinguishable from a missing default.
    next.set("alpha", alpha);
    next.set("eta", eta);
    next.set("fb", fb);
    next.set("a", accel);
    set("rm", rollerMass);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed, speedUnit, diameterMm, mass, duty, mu, alpha, eta, fb, accel, rollerMass]);

  function onDuty(next: string) {
    const d = next as Duty;
    setDuty(d);
    const def = DUTY_DEFAULT_MU[d];
    if (def != null) setMu(fmtInput(def));
  }

  function onUnit(next: string) {
    const unit = next as SpeedUnit;
    const n = parseNum(speed);
    if (n != null && n > 0 && unit !== speedUnit) {
      setSpeed(unit === "m/s" ? fmtInput(n / 60) : fmtInput(n * 60));
    }
    setSpeedUnit(unit);
  }

  const vRaw = parseNum(speed);
  const dRaw = parseNum(diameterMm);
  const mRaw = parseNum(mass);
  const hoist = duty === "hijsen";
  const muRaw = hoist ? 0 : parseNum(mu);
  const alphaRaw = parseNum(alpha);
  const etaRaw = parseNum(eta);
  const fbRaw = parseNum(fb);
  const aRaw = parseNum(accel);
  const rollerMassRaw = parseNum(rollerMass);
  const showRollerMass = aRaw != null && aRaw !== 0;
  const alphaInvalid = duty === "helling" && (alphaRaw == null || alphaRaw > 90);

  const v_ms = vRaw != null ? toMetersPerSecond(vRaw, speedUnit) : null;
  const D_m = dRaw != null ? dRaw / 1000 : null;

  const result =
    v_ms != null &&
    D_m != null &&
    mRaw != null &&
    muRaw != null &&
    etaRaw != null &&
    fbRaw != null &&
    aRaw != null &&
    (!showRollerMass || !rollerMass.trim() || rollerMassRaw != null) &&
    !alphaInvalid
      ? sizeMotor({
          v_ms,
          D_m,
          mass_kg: mRaw,
          duty,
          mu: muRaw,
          alpha_deg: alphaRaw ?? 0,
          eta: etaRaw,
          fb: fbRaw,
          a_ms2: aRaw ?? 0,
          rollerMass_kg: showRollerMass ? (rollerMassRaw ?? undefined) : undefined,
        })
      : null;

  const hoistNote = tx(
    locale,
    "Hijsen bij één werkpunt met directe kabel (1 op 1). Controleer rem, aanloop, inschakelduur en veiligheid apart.",
    "Hoisting at one operating point with a single line (1 to 1). Check braking, starting, duty cycle and safety separately.",
  );
  const copy = useMemo(
    () => (result ? copyLine(result, locale) + (hoist ? "\n" + hoistNote : "") : ""),
    [result, locale, hoist, hoistNote],
  );

  const showMuMain = duty === "helling";
  const showMuAdvanced = duty !== "hijsen" && duty !== "helling";
  const showAlpha = duty === "helling";
  const familyHintText = tx(locale, FAMILY_HINT[duty], FAMILY_HINT_EN[duty]);
  const dutyLabel: Record<Duty, string> = {
    rollenbaan: tx(locale, "Rollenbaan", "Roller conveyor"),
    band: tx(locale, "Band", "Belt"),
    helling: tx(locale, "Helling", "Incline"),
    hijsen: tx(locale, "Hijsen", "Hoisting"),
  };

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {dutyLabel[duty]}
        </h2>
        <Note>
          {hoist ? (
            <span data-report-result={result ? true : undefined}>{hoistNote}</span>
          ) : (
            tx(
              locale,
              "Aangedreven rol of trommel. Berekent n, F, T en P bij één werkpunt.",
              "Driven roller or drum. Calculates n, F, T and P at one operating point.",
            )
          )}
        </Note>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <ValidatedNumField
              label={
                hoist
                  ? tx(locale, "Hijssnelheid", "Hoisting speed")
                  : tx(locale, "Transportsnelheid", "Conveyor speed")
              }
              id="motor-speed"
              validateInitially={search.speed !== undefined}
              value={speed}
              onChange={setSpeed}
              error={
                vRaw == null || vRaw <= 0
                  ? tx(locale, "Vul een getal groter dan 0 in.", "Enter a number greater than 0.")
                  : undefined
              }
            />
            <div className="w-24 shrink-0">
              <Field label={tx(locale, "Eenheid", "Unit")}>
                <SelectInput value={speedUnit} onChange={onUnit}>
                  <option value="m/min">m/min</option>
                  <option value="m/s">m/s</option>
                </SelectInput>
              </Field>
            </div>
          </div>
          <ValidatedNumField
            label={
              hoist
                ? tx(locale, "Effectieve trommeldiameter (mm)", "Effective drum diameter (mm)")
                : tx(locale, "Roldiameter (mm)", "Roller diameter (mm)")
            }
            id="motor-diameter"
            validateInitially={search.d !== undefined}
            value={diameterMm}
            onChange={setDiameterMm}
            error={
              dRaw == null || dRaw <= 0
                ? tx(locale, "Vul een getal groter dan 0 in.", "Enter a number greater than 0.")
                : undefined
            }
          />
          <ValidatedNumField
            label={tx(locale, "Massa (kg)", "Mass (kg)")}
            id="motor-mass"
            validateInitially={search.mass !== undefined}
            value={mass}
            onChange={setMass}
            error={
              mRaw == null || mRaw <= 0
                ? tx(locale, "Vul een getal groter dan 0 in.", "Enter a number greater than 0.")
                : undefined
            }
          />
          <Field label={tx(locale, "Bedrijf", "Duty")}>
            <SelectInput value={duty} onChange={onDuty}>
              <option value="rollenbaan">
                {tx(locale, "Rollenbaan (μ = 0,03)", "Roller conveyor (μ = 0.03)")}
              </option>
              <option value="band">{tx(locale, "Band (μ = 0,10)", "Belt (μ = 0.10)")}</option>
              <option value="helling">{tx(locale, "Helling (μ + α°)", "Incline (μ + α°)")}</option>
              <option value="hijsen">{tx(locale, "Hijsen", "Hoisting")}</option>
            </SelectInput>
          </Field>
          {showMuMain ? (
            <Field label="μ">
              <NumInput id="motor-mu" value={mu} onChange={setMu} />
            </Field>
          ) : null}
          {showAlpha ? (
            <ValidatedNumField
              label={tx(locale, "Helling α (0–90°)", "Incline α (0–90°)")}
              id="motor-alpha"
              validateInitially={search.alpha !== undefined}
              value={alpha}
              onChange={setAlpha}
              error={
                alphaInvalid
                  ? tx(
                      locale,
                      "Vul een hoek in voor de hellingberekening.",
                      "Enter an angle for the incline calculation.",
                    )
                  : undefined
              }
            />
          ) : null}
        </div>

        <details className="mt-6" open={initialEtaInvalid || initialFbInvalid || undefined}>
          <summary className="cursor-pointer text-sm font-medium text-ink">
            {tx(locale, "Geavanceerd (η, f_b, μ, a)", "Advanced (η, f_b, μ, a)")}
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ValidatedNumField
              label={tx(locale, "Rendement η", "Efficiency η")}
              id="motor-eta"
              validateInitially={initialEtaInvalid}
              value={eta}
              onChange={setEta}
              error={
                etaRaw == null || etaRaw <= 0 || etaRaw > 1
                  ? tx(
                      locale,
                      "Vul een getal groter dan 0 en maximaal 1 in.",
                      "Enter a number greater than 0 and at most 1.",
                    )
                  : undefined
              }
            />
            <ValidatedNumField
              label={tx(locale, "Bedrijfsfactor f_b", "Service factor f_b")}
              id="motor-fb"
              validateInitially={initialFbInvalid}
              value={fb}
              onChange={setFb}
              error={
                fbRaw == null || fbRaw < 1
                  ? tx(
                      locale,
                      "Vul een bedrijfsfactor van minimaal 1 in.",
                      "Enter a service factor of at least 1.",
                    )
                  : undefined
              }
            />
            {showMuAdvanced ? (
              <Field label={tx(locale, "μ (overschrijven)", "μ (override)")}>
                <NumInput id="motor-mu-adv" value={mu} onChange={setMu} />
              </Field>
            ) : null}
            <Field label={tx(locale, "Versnelling a (m/s²)", "Acceleration a (m/s²)")}>
              <NumInput id="motor-accel" value={accel} onChange={setAccel} />
            </Field>
            {showRollerMass ? (
              <Field
                label={tx(
                  locale,
                  "Rol- of trommelmassa (kg, optioneel)",
                  "Roller or drum mass (kg, optional)",
                )}
              >
                <NumInput id="motor-roller-mass" value={rollerMass} onChange={setRollerMass} />
              </Field>
            ) : null}
          </div>
          <Note>
            {tx(
              locale,
              "Standaard η = 0,85 en f_b = 1,2. Versnelling staat uit (a = 0). Bij hijsen telt μ niet mee. η = 0,85 past bij een parallelas- of kegelwielreductor; een wormreductor ligt vaak lager (η ≈ 0,5–0,85, afhankelijk van de overbrengverhouding) — pas η aan zodra de reductorfamilie bekend is.",
              "Default η = 0.85 and f_b = 1.2. Acceleration is off (a = 0). For hoisting, μ does not count. η = 0.85 fits a parallel-shaft or bevel-helical reducer; a worm reducer is often lower (η ≈ 0.5–0.85, depending on the ratio) — adjust η once the reducer family is known.",
            )}
          </Note>
          {showRollerMass ? (
            <Note>
              {tx(
                locale,
                "Bij versnelling telt de rotatietraagheid van de rol of trommel mee (massieve cilinder, J = 0,5·m·r² — vul de massa in om dit mee te nemen). De teruggerekende inertie van reductor en motorrotor zit hier niet in: die hangt af van de overbrengverhouding, dus pas te bepalen na motorkeuze — reken dat na als tweede stap.",
                "Under acceleration, the rotational inertia of the roller or drum counts too (solid cylinder, J = 0.5·m·r² — enter its mass to include it). Gearbox and motor-rotor inertia reflected through the ratio aren't included: that depends on the ratio, only known after picking a motor — check that as a second pass.",
              )}
            </Note>
          ) : null}
        </details>

        {result ? (
          <>
            <p className="mt-5 text-sm text-muted">
              {tx(
                locale,
                `${familyHintText}. 4-polig 50 Hz is een familie-indicatie, geen gemeten toerental.`,
                `${familyHintText}. 4-pole 50 Hz is a family indication, not a measured speed.`,
              )}
            </p>
            <ResultGrid
              items={[
                {
                  label: hoist ? tx(locale, "n_trommel", "n_drum") : "n_rol",
                  value: `${numberFor(locale, fmtDotComma, result.n_rpm, 1)} ${tx(locale, "omw/min", "RPM")}`,
                },
                { label: "F", value: `${numberFor(locale, fmtNl, result.F, 0)} N` },
                {
                  label: hoist
                    ? tx(locale, "T (trommelas, zonder f_b)", "T (drum shaft, no f_b)")
                    : tx(locale, "T (as rol, zonder f_b)", "T (roller shaft, no f_b)"),
                  value: `${numberFor(locale, fmtDotComma, result.T, 2)} Nm`,
                },
                {
                  label: "P_as",
                  value: `${numberFor(locale, fmtDotComma, result.P_as_kW, 3)} kW`,
                },
                {
                  label: "P_motor",
                  value: `${numberFor(locale, fmtDotComma, result.P_motor_kW, 3)} kW`,
                },
                {
                  label: "IEC 60034",
                  value:
                    result.iecKw != null
                      ? `${numberFor(locale, fmtKw, result.iecKw)} kW`
                      : result.iecOverRange
                        ? tx(
                            locale,
                            `boven ${numberFor(locale, fmtKw, IEC_KW[IEC_KW.length - 1])} kW — geen stap in deze reeks`,
                            `above ${numberFor(locale, fmtKw, IEC_KW[IEC_KW.length - 1])} kW — no step in this series`,
                          )
                        : "—",
                },
                {
                  label: tx(locale, "i (4-polig 50 Hz)", "i (4-pole 50 Hz)"),
                  value:
                    result.i == null ? "—" : `≈ ${numberFor(locale, fmtDotComma, result.i, 1)}`,
                },
                {
                  label: tx(locale, "Reductorfamilie", "Gearbox family"),
                  value: familyHintText,
                },
              ]}
            />
            <Note>
              {tx(
                locale,
                `T is het kale asmoment (F · D/2), zonder bedrijfsfactor f_b. P_motor is al met f_b vermenigvuldigd. Voor een reductor die op uitgangskoppel wordt geselecteerd: gebruik T × f_b = ${numberFor(locale, fmtDotComma, result.T * result.fb, 2)} Nm, niet het kale T.`,
                `T is the bare shaft torque (F · D/2), without the service factor f_b. P_motor already has f_b applied. When sizing a reducer on output torque: use T × f_b = ${numberFor(locale, fmtDotComma, result.T * result.fb, 2)} Nm, not the bare T.`,
              )}
            </Note>
            {result.rollerAccelForce !== 0 ? (
              <Note>
                {tx(
                  locale,
                  `Waarvan ${numberFor(locale, fmtDotComma, result.rollerAccelForce, 0)} N (in F, T en P hierboven) door de rotatietraagheid van de rol of trommel tijdens versnellen.`,
                  `Of which ${numberFor(locale, fmtDotComma, result.rollerAccelForce, 0)} N (in F, T and P above) is the rotational inertia of the roller or drum during acceleration.`,
                )}
              </Note>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
            {result.T > 0 ? (
              <div className="mt-5 rounded-md border border-border-strong bg-bg p-4">
                <p className="text-sm leading-relaxed text-muted">
                  {tx(
                    locale,
                    "Draagt het aangedreven asdeel dit koppel? Neem het over voor een eerste controle op zuivere torsie en kies daar zelf een onderbouwde toelaatbare schuifspanning voor materiaal en toepassing; piekbelasting, buiging, vermoeiing en spiebanen blijven buiten die controle.",
                    "Does the driven shaft section carry this torque? Pass it into a first pure-torsion check and choose a justified allowable shear stress there for the material and application; peak load, bending, fatigue and keyways remain outside that check.",
                  )}
                </p>
                <Link
                  className="mt-3 inline-flex min-h-11 items-center rounded-md border border-border-strong px-3 text-sm font-medium text-ink hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  to={`/calculators/shaft-diameter?t=${encodeURIComponent(driveQueryNumber(result.T))}&tau=`}
                >
                  {tx(
                    locale,
                    "Controleer as op berekend koppel",
                    "Check shaft at calculated torque",
                  )}{" "}
                  →
                </Link>
              </div>
            ) : null}
          </>
        ) : alphaInvalid || fbRaw == null || fbRaw < 1 ? null : etaRaw != null &&
          !(etaRaw > 0 && etaRaw <= 1) ? (
          <p className="mt-5 text-sm text-muted">
            {tx(
              locale,
              "Rendement η moet groter dan 0 en maximaal 1 (100%) zijn — een aandrijving kan geen vermogen toevoegen.",
              "Efficiency η must be greater than 0 and at most 1 (100%) — a driven mechanism cannot add power.",
            )}
          </p>
        ) : (
          <p className="mt-5 text-sm text-muted">
            {tx(
              locale,
              "Controleer snelheid, diameter en massa (> 0) en de geavanceerde invoer (μ, versnelling en rol- of trommelmassa ≥ 0). De aandrijfkracht moet positief zijn.",
              "Check speed, diameter and mass (> 0) and advanced inputs (μ, acceleration and roller or drum mass ≥ 0). Driving force must be positive.",
            )}
          </p>
        )}
      </CalcPanel>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {tx(locale, "Bedrijfsformules", "Duty formulas")}
        </h2>
        <Note>
          {tx(
            locale,
            "SI intern. n [rpm] = 60 v / (π D), T = F · D/2, P_as = F · v, P_motor = P_as / η · f_b. Optioneel + m a.",
            "SI internally. n [rpm] = 60 v / (π D), T = F · D/2, P_as = F · v, P_motor = P_as / η · f_b. Optionally + m a.",
          )}
        </Note>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{tx(locale, "Bedrijf", "Duty")}</th>
                <th>F</th>
                <th>{tx(locale, "μ-default", "μ default")}</th>
                <th>{tx(locale, "Familie", "Family")}</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["rollenbaan", "m g μ", "0,03"],
                  ["band", "m g μ", "0,10"],
                  ["helling", "m g (μ cos(α) + sin(α))", "0,03"],
                  ["hijsen", "m g", "—"],
                ] as const
              ).map(([id, formula, muDef]) => (
                <tr key={id} className={id === duty ? "is-active" : ""}>
                  <th scope="row">{dutyLabel[id]}</th>
                  <td>{formula}</td>
                  <td>{muDef}</td>
                  <td>{tx(locale, FAMILY_HINT[id], FAMILY_HINT_EN[id])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-subtle">
          {tx(locale, "Bron μ-defaults:", "Source for μ defaults:")}{" "}
          <a
            href="https://www.engineeringtoolbox.com/rolling-friction-resistance-d_1303.html"
            className="text-accent hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Engineering ToolBox — rolling resistance
          </a>
          {tx(
            locale,
            ". Richtwaarden, geen normtabel — meet of vraag de fabrikant na bij kritieke aandrijvingen.",
            ". Indicative values, not a standard table — measure or check with the manufacturer for critical drives.",
          )}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {tx(locale, "IEC 60034 kW-stappen", "IEC 60034 kW steps")}
        </h2>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>P (kW)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {IEC_KW.map((kw) => (
                <tr key={kw} className={kw === result?.iecKw ? "is-active" : ""}>
                  <th scope="row">{numberFor(locale, fmtKw, kw)}</th>
                  <td>{kw === result?.iecKw ? tx(locale, "volgende stap", "next step") : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-subtle">
          {tx(locale, "Bron:", "Source:")} IEC 60034-1 (
          {tx(locale, "voorkeurreeks vermogens, R20", "preferred power ratings, R20 series")}).
        </p>
      </section>
    </>
  );
}
