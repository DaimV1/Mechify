import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { advancedModels, evaluateAdvanced, fieldKeys } from "@/lib/calculators/advanced-tools";
import { useLocale } from "@/lib/i18n/locale";
import { CalcPanel, CopyLink, CopyResult, Field, NumInput, SelectInput } from "./calc-ui";

const errors: Record<string, [string, string]> = {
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

function Sketch({ id, values }: { id: string; values: Record<string, number> }) {
  const radius = 12 + (25 * values.diameter) / (values.diameter + 35);
  const coil = 4 + 30 / values.index;
  const a = 10 + (40 * values.throat) / (values.throat + 5);
  const end = 222 + 52 * Math.tanh((values.growth / values.length) * 1000);
  return (
    <svg
      viewBox="0 0 320 145"
      width="100%"
      aria-hidden="true"
      fill="none"
      stroke="#adbfbe"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      fontSize="16"
      fontFamily="monospace"
    >
      {id === "combined-shaft" ? (
        <>
          <rect x="44" y={76 - radius} width="219" height={radius * 2} fill="#20343a" />
          <ellipse cx="263" cy="76" rx={radius * 0.55} ry={radius} fill="#172428" />
          <path d="M22 76H295" strokeDasharray="9 5" />
          <path
            d={`M220 ${76 - radius}v${radius * 2}m-5 -5l5 5 5 -5M215 ${81 - radius}l5 -5 5 5M69 37a34 34 0 1 1-28 55m-1 10 1-10 10 1M105 29q40 -22 80 0l-3 -9m3 9-9 2`}
            stroke="#48e5d0"
          />
          <g stroke="none" fill="#48e5d0">
            <text x="144" y="35">
              M
            </text>
            <text x="18" y="63">
              T
            </text>
            <text x="227" y="71">
              d
            </text>
          </g>
        </>
      ) : id === "spring" ? (
        <>
          <path d="M18 45v60M302 45v60M160 10v125" strokeDasharray="5 5" />
          <path
            d="M55 75 H75 L88 36 L112 114 L136 36 L160 114 L184 36 L208 114 L232 36 L245 75 H265"
            strokeWidth={coil}
          />
          <path
            d="M12 75h35l-7 -6m7 6-7 6M308 75h-35l7 -6m-7 6 7 6M253 36v78m-6 -78h12m-12 78h12"
            stroke="#48e5d0"
          />
          <g stroke="none" fill="#48e5d0">
            <text x="25" y="63">
              F
            </text>
            <text x="260" y="54">
              D
            </text>
            <text x="100" y="24">
              d
            </text>
          </g>
        </>
      ) : id === "weld" ? (
        <>
          <path d="M25 92h123v22H25ZM65 92V22h20v70" />
          <path d={`M85 92h${a}l-${a} -${a}Z`} fill="#28665d" />
          <path
            d={`M85 92l${a / 2} -${a / 2}L131 31h12M181 51h102M181 45v12m102-12v12M200 25h92l-8 -5m8 5-8 5`}
            stroke="#48e5d0"
          />
          <path d="M169 67h127v49H169ZM181 75h102v10H181ZM181 98h102v10H181Z" />
          <g stroke="none" fill="#48e5d0">
            <text x="134" y="24">
              a
            </text>
            <text x="229" y="47">
              L/2
            </text>
            <text x="181" y="30">
              F
            </text>
          </g>
        </>
      ) : id === "conveyor" ? (
        <>
          <rect x="26" y={90 - radius} width="268" height={radius * 2} rx={radius} />
          <circle cx={26 + radius} cy="90" r={radius - 4} />
          <circle cx={294 - radius} cy="90" r={radius - 4} />
          <rect x="110" y={56 - radius} width="81" height="34" fill="#20343a" />
          <path
            d={`M203 36h76l-8 -5m8 5-8 5M${294 - radius} ${90 - radius}v${2 * radius}`}
            stroke="#48e5d0"
          />
          <g stroke="none" fill="#48e5d0">
            <text x="143" y={78 - radius}>
              m
            </text>
            <text x="224" y="28">
              v
            </text>
            <text x={275 - radius} y="95">
              D
            </text>
          </g>
        </>
      ) : (
        <>
          <path d="M40 23v101M40 42h182v25H40M40 30h182M222 24v105" strokeDasharray="6 3" />
          <path d={`M40 83H${end}v25H40ZM222 119H${end}m0-7v14`} stroke="#48e5d0" fill="#20343a" />
          <g stroke="none" fill="#48e5d0">
            <text x="125" y="24">
              L
            </text>
            <text x="106" y="101">
              L + ΔL
            </text>
            <text x="228" y="135">
              ΔL
            </text>
          </g>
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
  const values = {
    ...Object.fromEntries(inputs.map((k) => [k, Number(raw[k].replace(",", "."))])),
    ...result,
  };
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
        </div>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          {result ? (
            <>
              <figure>
                <figcaption>
                  {i ? "Schematic · not to scale" : "Schematisch · niet op schaal"}
                </figcaption>
                <Sketch id={id} values={values} />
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
