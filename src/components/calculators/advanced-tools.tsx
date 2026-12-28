import { ShaftKeywayLink } from "./shaft-keyway-link";
import { useId, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { G } from "@/lib/toolkit/motor";
import {
  springTravel,
  thermalClearance,
  advancedModels,
  evaluateAdvanced,
  fieldKeys,
} from "@/lib/calculators/advanced-tools";
import { useLocale } from "@/lib/i18n/locale";
import { CalcPanel, CopyLink, CopyResult, Field, NumInput, SelectInput } from "./calc-ui";

import { BlueprintPaints } from "../blueprint-paints";
import { Dimension, DrawingHint } from "./dimension";
import "./advanced-dimensions.css";

const errors: Record<string, [string, string]> = {
  integer: ["Voer een positief geheel getal in.", "Enter a positive integer."],
  number: ["Vul een geldig getal in.", "Enter a valid number."],
  range: [
    "Gebruik 0 of een absolute waarde van 10⁻¹² tot 10¹² binnen het veldbereik.",
    "Use zero or a magnitude from 10⁻¹² to 10¹² within the field limits.",
  ],
  percent: [
    "Vul een rendement in boven 0 t/m 100%.",
    "Enter an efficiency above 0 and up to 100%.",
  ],
  positive: ["Voer een waarde groter dan nul in.", "Enter a value greater than zero."],
  nonnegative: ["Voer nul of een positieve waarde in.", "Enter zero or a positive value."],
  mode: ["Kies een geldige uitkomst.", "Select a valid target."],
  index: [
    "Buiten dit model. Kies maten en belasting voor 4 ≤ D/d ≤ 12.",
    "Outside this model. Choose dimensions and loading for 4 ≤ D/d ≤ 12.",
  ],
  length: [
    "Deze combinatie geeft geen positieve lengte. Controleer tekens en eenheden.",
    "This combination gives a non-positive length. Check signs and units.",
  ],
  singular: [
    "Geen unieke positieve maat of oplossing. Controleer de nulwaarden.",
    "No unique size or solution. Check zero inputs.",
  ],
};

function Sketch({
  id,
  values,
  inputs,
  label,
}: {
  id: string;
  values: Record<string, number>;
  inputs: string[];
  label: (key: string) => string;
}) {
  const nl = useLocale().locale === "nl";
  const paint = useId();
  const steel = `url(#${paint}-steel)`;
  const hatch = `url(#${paint}-hatch)`;
  const radius = 12 + (25 * values.diameter) / (values.diameter + 35);
  const spring =
    "M55 75 H75 L88 36 L112 114 L136 36 L160 114 L184 36 L208 114 L232 36 L245 75 H265";
  const coil = 4 + 30 / values.index;
  const leg = 10 + (29 * values.throat) / (values.throat + 5);
  const end = 222 + 52 * Math.tanh((values.growth / values.length) * 1000);

  function mark(key: string, symbol: string, x: number, y: number, lines?: ReactNode) {
    const editable = inputs.includes(key);
    const width = symbol.length > 1 ? 46 : 34;
    return (
      <Dimension
        field={editable ? id + "-" + key : undefined}
        label={label(key)}
        hit={[x - width / 2, y - 17, width, 34]}
      >
        <g className={editable ? "bp-dims advanced-input" : "bp-dims advanced-output"}>
          {lines}
          {editable && (
            <rect x={x - width / 2 + 2} y={y - 13} width={width - 4} height="26" rx="5" />
          )}
          <text x={x} y={y + 6} textAnchor="middle" fill="currentColor" stroke="none">
            {symbol}
          </text>
        </g>
      </Dimension>
    );
  }
  return (
    <svg
      className="advanced-view tool-blueprint"
      viewBox="0 0 320 158"
      width="100%"
      role="group"
      aria-label={nl ? "Maten en grootheden" : "Dimensions and quantities"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
      strokeLinecap="round"
      fontSize="17"
      fontFamily="var(--mono)"
      fontWeight="600"
    >
      <BlueprintPaints id={paint} />
      {id === "combined-shaft" ? (
        <>
          <path
            className="advanced-move bp-profile"
            pathLength="1"
            fill={steel}
            d={`M44 ${88 - radius}H263v${2 * radius}H44a${radius * 0.55} ${radius} 0 0 1 0 ${-2 * radius}Z`}
          />
          <ellipse cx="263" cy="88" rx={radius * 0.55} ry={radius} className="advanced-end" />
          <g className="bp-detail" strokeWidth="0.85">
            <ellipse cx="263" cy="88" rx={(radius - 3) * 0.55} ry={radius - 3} />
            <path
              className="advanced-move"
              d={`M48 ${88 + radius}a${radius * 0.55} ${radius} 0 0 1 0 ${-2 * radius}`}
            />
          </g>
          <path d="M22 88H298M263 42V134" className="bp-axis" />
          {mark("torque", "T", 25, 55, <path d="M69 49a34 34 0 1 1-28 55m-1 10 1-10 10 1" />)}
          {mark("bending", "M", 147, 20, <path d="M105 44q42 -18 84 0l-3 -9m3 9-9 2" />)}
          {mark(
            "diameter",
            "d",
            219,
            25,
            <path
              className="advanced-move"
              d={`M219 39V${88 - radius}v${radius * 2}m-5 -5l5 5 5 -5M214 ${93 - radius}l5 -5 5 5`}
            />,
          )}
        </>
      ) : id === "spring" ? (
        <>
          <path d="M48 75H272M88 36H259M112 114H259" className="bp-axis" />
          <path className="advanced-coil bp-profile" pathLength="1" d={spring} strokeWidth={coil} />
          <g className="bp-detail">
            <path className="advanced-coil" stroke={steel} d={spring} strokeWidth={coil - 2} />
            <path d={spring} strokeWidth="0.9" opacity=".55" />
          </g>
          {mark("force", "F", 25, 49, <path d="M12 75h35l-7 -6m7 6-7 6" />)}
          <path className="advanced-output bp-dims" d="M308 75h-35l7 -6m-7 6 7 6" />
          {mark("wire", "d", 112, 19, <path d="M112 32L100 75" />)}
          {mark("mean", "D", 275, 42, <path d="M253 36v78m-6 -78h12m-12 78h12" />)}
        </>
      ) : id === "weld" ? (
        <>
          <path className="bp-profile" pathLength="1" fill={hatch} d="M12 107H152v22H12Z" />
          <path
            className="bp-profile"
            pathLength="1"
            fill={hatch}
            transform="translate(150 0) scale(-1 1)"
            d="M65 107V36h20v71"
          />
          <path
            className="advanced-move bp-profile"
            pathLength="1"
            fill={`url(#${paint}-sleeve)`}
            d={`M85 107h${leg}l-${leg} -${leg}ZM65 107h-${leg}l${leg} -${leg}Z`}
          />
          <path className="bp-profile" pathLength="1" fill={steel} d="M169 82h139v49H169Z" />
          <path
            className="bp-detail"
            fill={`url(#${paint}-sleeve)`}
            d="M187 90h102v10H187ZM187 113h102v10H187Z"
          />
          <path className="bp-axis" d="M162 106.5H315" />
          <path className="advanced-extension bp-dims" d="M187 53V87M289 53V87" />
          {mark(
            "throat",
            "a",
            130,
            37,
            <path className="advanced-move" d={`M85 107l${leg / 2} -${leg / 2}L130 51`} />,
          )}
          {mark("load", "F", 186, 22, <path d="M205 22h90l-8 -5m8 5-8 5" />)}
          {mark("length", "L/2", 238, 58, <path d="M187 58h102M187 52v12m102-12v12" />)}
        </>
      ) : id === "conveyor" ? (
        <>
          <rect
            className="bp-profile"
            pathLength="1"
            x="26"
            y={100 - radius}
            width="268"
            height={radius * 2}
            rx={radius}
          />
          {[26 + radius, 294 - radius].map((cx, i) => (
            <g key={i}>
              <circle
                className="bp-profile"
                pathLength="1"
                fill={steel}
                cx={cx}
                cy="100"
                r={radius - 4}
              />
              <g className="bp-detail" strokeWidth=".9">
                <circle cx={cx} cy="100" r={radius - 6} />
                <circle cx={cx} cy="100" r={radius * 0.28} className="advanced-end" />
              </g>
            </g>
          ))}
          <path className="bp-axis" d="M15 100H305" />
          <rect
            x="110"
            y={66 - radius}
            width="81"
            height="34"
            className="bp-profile"
            pathLength="1"
            fill={hatch}
          />
          {mark(
            "payload",
            "m",
            150,
            138,
            <path className="advanced-move" d={`M150 ${83 - radius}V124`} strokeDasharray="3 4" />,
          )}
          {mark("speed", "v", 214, 24, <path d="M233 24h52l-8 -5m8 5-8 5" />)}
          {mark(
            "diameter",
            "D",
            215,
            101,
            <path
              className="advanced-move"
              d={`M${294 - radius} ${100 - radius}v${2 * radius}m-5 -5l5 5 5 -5M${289 - radius} ${105 - radius}l5 -5 5 5`}
            />,
          )}
        </>
      ) : (
        <>
          <path d="M40 23v101M40 42h182v25H40M222 24v105" className="bp-axis" />
          <rect
            x="40"
            y="83"
            width={end - 40}
            height="25"
            className="bp-profile"
            pathLength="1"
            fill={steel}
          />
          <path
            className="advanced-extension advanced-move bp-dims"
            d={`M${end} 83V122M222 70V122`}
          />
          <text className="bp-dims" x="106" y="101" fill="currentColor" stroke="none">
            L + ΔL
          </text>
          {mark("length", "L", 131, 23, <path d="M40 23h182m-7 -4l7 4-7 4M47 19l-7 4 7 4" />)}
          {mark("temperature", "ΔT", 273, 55)}
          {mark(
            "growth",
            "ΔL",
            222,
            137,
            <path className="advanced-move" d={`M222 118H${end}m0-7v14M222 111v14`} />,
          )}
        </>
      )}
    </svg>
  );
}

export function AdvancedTool({ id }: { id: string }) {
  const { locale } = useLocale();
  const i = locale === "nl" ? 0 : 1;
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useState(() => new URLSearchParams(search));
  const model = advancedModels[id];
  const target = params.get("mode") ?? model.targets[0];
  const valid = model.targets.includes(target);
  const { inputs, outputs } = fieldKeys(id, valid ? target : model.targets[0]);
  const field = model.fields;
  const raw = Object.fromEntries(inputs.map((k) => [k, params.get(k) ?? String(field[k][3])]));
  const { result, error, errors: problems } = evaluateAdvanced(id, target, raw);
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  function label(k: string) {
    if (k === "stress" && target === "diameter")
      return i ? "Allowable von Mises stress" : "Toelaatbare von Mises-spanning";
    if (k === "shear" && id === "weld" && target !== "shear")
      return i ? "Allowable shear stress" : "Toelaatbare schuifspanning";
    return field[k][i];
  }
  const unit = (k: string) => (field[k][2] === "rpm" && !i ? "omw/min" : field[k][2]);
  function format(k: string) {
    const value = result![k] || 0;
    return (
      value.toLocaleString(i ? "en-GB" : "nl-NL", {
        maximumSignificantDigits: 8,
        useGrouping: false,
        notation:
          Math.abs(value) >= 1e9 || (value !== 0 && Math.abs(value) < 1e-5)
            ? "scientific"
            : "standard",
      }) +
      " " +
      unit(k)
    );
  }
  const scope = model.scope[i];
  const tr = (nl: string, en: string) => (i ? en : nl);
  const values = {
    ...Object.fromEntries(inputs.map((k) => [k, Number(raw[k].replace(",", "."))])),
    ...result,
  };
  const extras: [string, string][] =
    id === "spring"
      ? [
          ["free", tr("Vrije lengte (mm)", "Free length (mm)")],
          ["total", tr("Totaal aantal windingen", "Total coils")],
        ]
      : id === "thermal-expansion"
        ? [
            ["start", tr("Begintemperatuur (°C)", "Initial temperature (°C)")],
            ["low", tr("Minimum (°C)", "Minimum (°C)")],
            ["high", tr("Maximum (°C)", "Maximum (°C)")],
            ["initialGap", tr("Beginspleet (mm)", "Initial gap (mm)")],
          ]
        : [];
  const extra = (key: string) => {
    const text = params.get(key)?.trim().replace(",", ".") ?? "";
    const n = Number(text);
    return /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Math.abs(n) <= 1e12 ? n : NaN;
  };
  const display = (n: number) =>
    n.toLocaleString(i ? "en" : "nl", { maximumSignificantDigits: 8, useGrouping: false });
  const travel =
    result && id === "spring"
      ? springTravel(values.wire, values.stroke, values.active, extra("total"), extra("free"))
      : null;
  const clearance =
    result && id === "thermal-expansion"
      ? thermalClearance(
          values.length,
          values.alpha,
          values.reference,
          extra("start"),
          extra("low"),
          extra("high"),
          extra("initialGap"),
        )
      : null;
  const check = travel
    ? [
        tr("Bloklengte ≈ ", "Solid height ≈ ") + display(travel.solid) + " mm",
        travel.blocked
          ? tr(
              "Slag bereikt of overschrijdt de bloklengte. Lineaire uitkomst niet bruikbaar.",
              "Stroke reaches or exceeds solid height. Linear result is not usable.",
            )
          : tr("Resterende slag tot blok ", "Travel to solid ") + display(travel.remaining) + " mm",
      ]
    : clearance
      ? [
          tr("Kleinste resterende spleet ", "Minimum remaining gap ") +
            display(clearance.remaining) +
            " mm " +
            tr("bij ", "at ") +
            display(clearance.critical) +
            " °C",
          clearance.remaining <= 0
            ? tr(
                "Contact of overlap. Vrije uitzetting wordt belemmerd.",
                "Contact or interference. Free expansion is constrained.",
              )
            : "",
        ]
      : id === "spring"
        ? [
            tr(
              "Slag niet getoetst. Vul de vrije lengte en meer totale dan actieve windingen in.",
              "Travel not checked. Enter free length and more total than active coils.",
            ),
          ]
        : id === "thermal-expansion"
          ? [
              tr(
                "Temperatuurbereik niet getoetst. Controleer minimum ≤ begintemperatuur ≤ maximum, temperaturen ≥ −273,15 °C, positieve eindlengtes en beginspleet ≥ 0.",
                "Temperature range not checked. Verify minimum ≤ initial temperature ≤ maximum, temperatures ≥ −273.15 °C, positive final lengths and initial gap ≥ 0.",
              ),
            ]
          : [];
  const extraScope =
    id === "spring"
      ? tr(
          "Gesloten, geslepen uiteinden. Bloklengte ≈ totaal aantal windingen × draaddiameter. Houd extra slagreserve aan.",
          "Closed and ground ends. Solid height ≈ total coils × wire diameter. Allow extra travel reserve.",
        )
      : tr(
          "Bereik apart van ΔT hierboven. Beginlengte en spleet gelden bij de begintemperatuur.",
          "Range separate from ΔT above. Initial length and gap apply at the initial temperature.",
        );
  const mass = values.payload + values.belt;
  return (
    <CalcPanel>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 gap-4">
          <Field label={i ? "Calculate" : "Bereken"}>
            <SelectInput
              value={valid ? target : ""}
              id={id + "-mode"}
              onChange={(v) => update("mode", v)}
              aria-invalid={!valid}
            >
              {!valid && (
                <option value="" disabled>
                  {errors.mode[i]}
                </option>
              )}
              {model.targets.map((k) => (
                <option key={k} value={k}>
                  {field[k][i]}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {inputs.map((k) => {
              const err = problems?.[k];
              const name = id + "-" + k;
              return (
                <div key={k} className="min-w-0">
                  <Field label={label(k) + (unit(k) ? " (" + unit(k) + ")" : "")}>
                    <NumInput
                      id={name}
                      value={raw[k]}
                      onChange={(v) => update(k, v)}
                      aria-invalid={!!err}
                      aria-describedby={err ? name + "-error" : undefined}
                    />
                  </Field>
                  {err && (
                    <p className="text-sm text-amber-300" id={name + "-error"}>
                      {errors[err][i]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {extras.length > 0 && (
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2">
                {id === "spring"
                  ? tr("Slagcontrole", "Travel check")
                  : tr("Spleet over temperatuurbereik", "Gap across temperature range")}
              </legend>
              {extras.map(([key, title]) => (
                <Field key={key} label={title}>
                  <NumInput
                    id={id + "-" + key}
                    value={params.get(key) ?? ""}
                    onChange={(v) => update(key, v)}
                  />
                </Field>
              ))}
              <p className="text-sm text-muted sm:col-span-2">{extraScope}</p>
            </fieldset>
          )}
        </div>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          {result ? (
            <>
              {check.length > 0 && (
                <div
                  role="status"
                  className={
                    travel?.blocked ||
                    (clearance && clearance.remaining <= 0) ||
                    (!travel && !clearance)
                      ? "text-amber-300"
                      : "text-ink"
                  }
                >
                  {check.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              )}
              <figure>
                <figcaption>
                  {i ? "Schematic · not to scale" : "Schematisch · niet op schaal"}
                </figcaption>
                <Sketch id={id} values={values} inputs={inputs} label={label} />
                <DrawingHint />
              </figure>
              <dl aria-live="polite" aria-atomic="true" className="mt-4 grid gap-2 sm:grid-cols-2">
                {outputs.map((k, n) => (
                  <div className={"px-4 py-3 " + (n === 0 ? "sm:col-span-2" : "")} key={k}>
                    <dt className="text-sm text-muted">{label(k)}</dt>
                    <dd
                      className={
                        "font-mono tabular-nums " + (n === 0 ? "text-2xl text-accent" : "text-base")
                      }
                    >
                      {format(k)}
                    </dd>
                  </div>
                ))}
              </dl>
              {id === "combined-shaft" && inputs.includes("diameter") && params.has("diameter") && (
                <ShaftKeywayLink diameter={raw.diameter} />
              )}
              {id === "conveyor" && mass > 0 && result.motor > 0 && (
                <div className="mt-4">
                  <Link
                    className="text-accent underline"
                    to={
                      "/calculators/motor-specification?" +
                      new URLSearchParams({
                        speed: String(values.speed),
                        unit: "m/s",
                        d: raw.diameter,
                        mass: String(mass),
                        duty: "band",
                        mu: String(values.resistance / (G * mass)),
                        eta: String(values.efficiency / 100),
                        a: raw.acceleration,
                        fb: "",
                      })
                    }
                  >
                    {tr(
                      "Neem het versnellingspunt over in Motorselectie",
                      "Transfer acceleration point to motor sizing",
                    )}{" "}
                    →
                  </Link>
                  <p className="text-sm text-muted">
                    {tr(
                      "Zelfde trommelkoppel en toerental via equivalente massa en μ = R/(mg). Kies de bedrijfsfactor.",
                      "Same drum torque and speed via equivalent mass and μ = R/(mg). Choose a service factor.",
                    )}
                  </p>
                </div>
              )}
              {id === "conveyor" && result.rpm <= 1e12 && result.power <= 1e12 && (
                <Link
                  className="mt-4 inline-block text-accent underline"
                  to={
                    "/calculators/drive-power?" +
                    new URLSearchParams({
                      mode: "torque",
                      n: String(result.rpm),
                      p: String(result.power),
                    })
                  }
                >
                  {i
                    ? "Use drum power and speed in the torque calculator →"
                    : "Gebruik trommelvermogen en toerental in de koppelberekening →"}
                </Link>
              )}
            </>
          ) : (
            <p role="status" className="text-amber-300">
              {error
                ? errors[error][i]
                : i
                  ? "Check the highlighted fields."
                  : "Controleer de gemarkeerde velden."}
            </p>
          )}
        </div>
      </div>
      <div className="mt-6 grid gap-3 border-t border-border pt-5 text-sm text-muted">
        <code className="text-ink [overflow-wrap:anywhere]">{model.formula}</code>
        <p>{scope}</p>
        {id === "spring" && (
          <a
            href="https://www.amft.com/docs/Associated-Springs-Spring-Guide-2025.pdf#page=45"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Associated Spring · {tr("Bloklengte", "Solid height")} ↗
          </a>
        )}
        <a className="w-fit underline" href={model.reference[1]} target="_blank" rel="noreferrer">
          {model.reference[0]} ↗
        </a>
      </div>
      <div className="flex flex-wrap gap-x-4">
        {result && (
          <CopyResult
            text={[
              ...outputs.map((k) => label(k) + " = " + format(k)),
              ...inputs.map((k) => label(k) + " = " + raw[k] + " " + unit(k)),
              ...extras.map(
                ([key, title]) =>
                  title + " = " + (Number.isFinite(extra(key)) ? params.get(key) : "—"),
              ),
              ...check,
              ...(extras.length ? [extraScope] : []),
              model.formula,
              scope,
              model.reference[1],
            ].join("\n")}
          />
        )}
        <CopyLink />
      </div>
    </CalcPanel>
  );
}
