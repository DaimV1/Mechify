import { useState, type ReactNode } from "react";
import { useSearchParams, useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { targets, inputsFor, solve } from "@/lib/calculators/inverse";
import { InverseDrawing } from "./inverse-drawing";
import { CalcPanel, Field, CopyLink, CopyResult } from "./calc-ui";

const descriptions: Record<string, [string, string, string, string]> = {
  motor: [
    "Motorvermogen",
    "Motor power",
    "Vast werkpunt met bedrijfsfactor ≥ 1. Controleer ook overbrenging, toerental en koppelkromme.",
    "Fixed operating point with service factor ≥ 1. Check gearing, speed and torque curve separately.",
  ],
  ratio: [
    "Uitgang",
    "Output",
    "Vaste reductie of versnelling, voorwaartse vermogensstroom.",
    "Fixed gearing, forward power flow.",
  ],
  shaft: [
    "Diameter",
    "Diameter",
    "Ronde as, alleen zuivere torsie. Controleer vermoeiing en kerfwerking apart.",
    "Round shaft, pure torsion only. Check fatigue and stress concentrations separately.",
  ],
  beam: [
    "Doorbuiging",
    "Deflection",
    "Q = puntlast of volledige lijnlast. c = maximale doorbuiging bij Q = 1 en I = 1 mm⁴. Kleine doorbuiging. Controleer sterkte apart.",
    "Q = point load or full-span UDL. c = maximum deflection at Q = 1 and I = 1 mm⁴. Small deflection. Check strength separately.",
  ],
  life: [
    "Levensduur",
    "Life",
    "Constante belasting, 90% betrouwbaarheid. Controleer statische belasting apart.",
    "Constant load, 90% reliability. Check static load separately.",
  ],
  bolt: [
    "Restklemkracht",
    "Residual clamp force",
    "Lineair model per bout. Controle op montagekracht en bedrijfskracht na zetten. Axiaal, zonder spreiding of aandraaitorsie.",
    "Linear model per bolt. Checks installation load and service load after settlement. Axial only, excluding scatter and tightening torsion.",
  ],
  buckling: [
    "Knikkracht",
    "Critical load",
    "Alleen elastische Euler-knik. Toets slankheid, vloeigrens en veiligheidsfactor apart.",
    "Elastic Euler buckling only. Check slenderness, yield and safety factor separately.",
  ],
};
export function SolveFor({ tool, children }: { tool: string; children: ReactNode }) {
  const { locale } = useLocale();
  const lang = locale === "nl" ? 0 : 1;
  const [query] = useSearchParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  // Router transitions may lag behind the next keystroke. Keep edits synchronous.
  const [draft, setDraft] = useState<Record<string, string>>({});
  const options = targets[tool];
  const index = Number(query.get("solve"));
  const mode = options[index - 1];
  function update(key: string, value: string) {
    const next = new URLSearchParams(query);
    for (const [name, raw] of Object.entries(draft)) next.set(name, raw);
    if (key === "solve" && value === "0") next.delete(key);
    else next.set(key, value);
    if (key !== "solve") setDraft((current) => ({ ...current, [key]: value }));
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const description = descriptions[tool];
  const fields = mode ? inputsFor(mode) : [];
  const inverseId = (key: string) => "inverse-" + tool + "-" + key;
  const values = fields.map(
    ({ key, field }) => draft["inv_" + key] ?? query.get("inv_" + key) ?? String(field[3]),
  );
  const answer = mode ? solve(mode, values) : null;
  const result =
    answer === null
      ? ""
      : answer.toLocaleString(lang ? "en-GB" : "nl-NL", {
          useGrouping: false,
          maximumSignificantDigits: 9,
        }) +
        " " +
        mode[2];
  return (
    <>
      <div
        className="mb-4 flex flex-wrap items-center gap-2 text-sm"
        role="group"
        aria-label={lang ? "Calculate" : "Bereken"}
      >
        <strong>{lang ? "Calculate" : "Bereken"}</strong>
        {options.length > 2 ? (
          <select
            aria-label={
              tool === "beam"
                ? lang
                  ? "Result and load case"
                  : "Resultaat en belastinggeval"
                : lang
                  ? "Result and bearing type"
                  : "Resultaat en lagertype"
            }
            className="min-w-0 max-w-full rounded-md bg-bg p-2 text-ink"
            value={mode ? index : 0}
            onChange={(event) => update("solve", event.target.value)}
          >
            {[description[lang], ...options.map((m) => m[lang])].map((label, i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          [description[lang], ...options.map((m) => m[lang])].map((label, i) => (
            <button
              type="button"
              className="rounded-md border border-border-strong px-3 py-2 transition-colors aria-pressed:border-accent aria-pressed:text-accent"
              aria-pressed={i === 0 ? !mode : index === i}
              key={label}
              onClick={() => update("solve", String(i))}
            >
              {label}
            </button>
          ))
        )}
      </div>
      {!mode ? (
        children
      ) : (
        <CalcPanel>
          <h2 className="text-xl font-semibold">{mode[lang]}</h2>
          <p className="mt-2 text-sm text-muted">
            {lang
              ? "Inverse calculations use separate inputs. Check the example values before use."
              : "Omgekeerd rekenen gebruikt eigen invoer. Controleer de voorbeeldwaarden voor gebruik."}
          </p>
          <p className="my-3 text-sm text-muted">{description[2 + lang]}</p>
          <div className="inverse-layout">
            <div className="min-w-0">
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(({ key, field }, i) => (
                  <Field key={key} label={field[lang] + (field[2] ? " (" + field[2] + ")" : "")}>
                    <input
                      id={inverseId(key)}
                      className="h-12 w-full rounded-md border border-border-strong bg-bg px-3 font-mono text-ink focus:border-accent"
                      inputMode="decimal"
                      value={values[i]}
                      onChange={(event) => update("inv_" + key, event.target.value)}
                    />
                  </Field>
                ))}
              </div>
              <p className="my-4 [overflow-wrap:anywhere]">{mode[4]}</p>
              <div aria-live="polite" className="mb-4 break-words">
                {answer === null ? (
                  <p role="alert">
                    {lang
                      ? "Check positive values, percentages and model limits."
                      : "Controleer positieve waarden, percentages en modelgrenzen."}
                    {tool === "motor" &&
                      (lang
                        ? " Service factor must be at least 1."
                        : " Bedrijfsfactor moet minstens 1 zijn.")}
                    {tool === "bolt" &&
                      (lang
                        ? " Check allowable bolt load and Φ (0–1)."
                        : " Controleer toelaatbare boutkracht en Φ (0–1).")}
                  </p>
                ) : (
                  <strong className="text-2xl text-accent">{result}</strong>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                {answer !== null && (
                  <CopyResult
                    text={[
                      mode[lang] + " = " + result,
                      description[2 + lang],
                      mode[4],
                      ...fields.map(
                        ({ field }, i) => field[lang] + " = " + values[i] + " " + field[2],
                      ),
                    ].join("\n")}
                  />
                )}
                <CopyLink />
              </div>
            </div>
            {answer !== null && (
              <InverseDrawing
                tool={tool}
                index={index}
                title={mode[lang] + " = " + result}
                inputs={fields.map(({ key, field }, i) => ({
                  id: inverseId(key),
                  key,
                  value: values[i],
                  unit: field[2],
                  name: field[lang],
                }))}
              />
            )}
          </div>
        </CalcPanel>
      )}
    </>
  );
}
