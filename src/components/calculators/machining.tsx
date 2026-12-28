import { solvedInput } from "@/lib/calculators/solved-input";
import { useId, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { machining, boltCircle, taper } from "@/lib/calculators/machining";
import { useLocale } from "@/lib/i18n/locale-context";
import { BlueprintPaints } from "../blueprint-paints";
import {
  CalcPanel,
  Field,
  NumInput,
  SelectInput,
  CopyLink,
  CopyResult,
  ResultGrid,
  SourceLink,
} from "./calc-ui";

export function Machining() {
  return <ShopTool tool="machining" />;
}
export function BoltCircle() {
  return <ShopTool tool="bolt-circle" />;
}
export function Taper() {
  return <ShopTool tool="taper" />;
}

function ShopTool({ tool }: { tool: "machining" | "bolt-circle" | "taper" }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const format = (n: number) =>
    n.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
      useGrouping: false,
      maximumSignificantDigits: 9,
      notation:
        Math.abs(n) >= 1e9 || (n !== 0 && Math.abs(n) < 0.00001) ? "scientific" : "standard",
    });
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => new URLSearchParams(search));
  const solvedFields: Record<string, string> = {};
  function edit(key: string, raw: string) {
    const next = new URLSearchParams(values);
    if (key === "solve" || key === "angle") {
      for (const [field, value] of Object.entries(solvedFields)) next.set(field, value);
    }
    if (["op", "speed"].includes(key)) next.delete("setting");
    next.set(key, raw);
    setValues(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const controls: ReactNode[] = [];
  const inputs: string[] = [];
  const results: { label: string; value: string }[] = [];
  const rows: string[][] = [];
  let xy = "";
  const id = useId();
  const paint = (name: string) => "url(#" + id + "-" + name + ")";
  const teal = "var(--bp-teal, #48e5d0)";
  const dim = {
    markerStart: paint("arrow"),
    markerEnd: paint("arrow"),
    stroke: teal,
    strokeWidth: 1,
  };
  const labels = { stroke: "none", fill: teal };
  let invalid = false;
  function choice(key: string, label: string, options: [string, string][]) {
    const raw = values.get(key) ?? options[0][0];
    const option = options.find((o) => o[0] === raw);
    if (!option) invalid = true;
    controls.push(
      <Field key={key} label={label}>
        <SelectInput
          value={option ? raw : ""}
          aria-invalid={!option}
          onChange={(v) => edit(key, v)}
        >
          {!option && (
            <option disabled value="">
              {t("Kies een optie", "Select an option")}
            </option>
          )}
          {options.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </SelectInput>
      </Field>,
    );
    inputs.push(label + " = " + option?.[1]);
    return option ? raw : options[0][0];
  }
  function num(
    key: string,
    label: string,
    initial: number | null,
    min = 0.000001,
    max = 1e6,
    integer = false,
  ) {
    const raw = values.get(key) ?? (initial === null ? "" : format(initial));
    // Taper results can become inputs again. Accept their unrounded decimal strings.
    const decimal =
      tool === "taper"
        ? /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/
        : /^[+-]?(?:\d+(?:[.,]\d{0,6})?|[.,]\d{1,6})$/;
    const n = decimal.test(raw.trim()) ? Number(raw.replace(",", ".")) : NaN;
    const bad = !(n >= min && n <= max) || (integer && !Number.isInteger(n));
    const error = id + "-" + key;
    if (bad) invalid = true;
    controls.push(
      <Field key={key} label={label}>
        <NumInput
          value={raw}
          onChange={(v) => edit(key, v)}
          aria-invalid={bad && raw !== ""}
          aria-describedby={bad && raw !== "" ? error : undefined}
        />
        {bad && raw !== "" && (
          <span className="text-ink" id={error}>
            {integer
              ? t("Geheel getal", "Integer")
              : tool === "taper"
                ? t("Getal", "Number")
                : t("Max. 6 decimalen", "Max. 6 decimal places")}{" "}
            · {format(min)} – {format(max)}
          </span>
        )}
      </Field>,
    );
    inputs.push(label + " = " + raw);
    return n;
  }
  function add(label: string, n: number, unit: string) {
    results.push({ label, value: format(n) + " " + unit });
  }
  let formula: string, note: string, title: string;
  let warning = "";
  let diagram: ReactNode;
  const known = t("Bekend", "Known");
  const solve = t("Bereken", "Calculate");
  if (tool === "machining") {
    title = t("Toerental en voeding", "Spindle speed and feed");
    const op = choice("op", t("Bewerking", "Operation"), [
      ["drill", t("Boren", "Drilling")],
      ["mill", t("Frezen", "Milling")],
      ["turn", t("Draaien", "Turning")],
    ]);
    const mill = op === "mill";
    const rpmLabel = t("Toerental n", "Spindle speed n");
    const vcLabel = t("Snijsnelheid vc", "Cutting speed vc");
    const byRpm =
      choice("speed", known + " · n / vc", [
        ["vc", vcLabel],
        ["rpm", rpmLabel],
      ]) === "rpm";
    const d = num(
      "d",
      op === "turn"
        ? t("Werkstuk-Ø D (mm)", "Workpiece Ø D (mm)")
        : mill
          ? t("Effectieve snij-Ø D (mm)", "Effective cutting Ø D (mm)")
          : t("Boor-Ø D (mm)", "Drill Ø D (mm)"),
      10,
    );
    const speed = byRpm
      ? num("rpm", rpmLabel + " (rpm)", null)
      : num("vc", vcLabel + " (m/min)", null);
    const stepLabel = mill
      ? t("Voeding per tand fz", "Feed per tooth fz")
      : t("Voeding per omwenteling f", "Feed per rev f");
    const rateLabel = t("Voedingssnelheid vf", "Feed rate vf");
    const mode = choice("feed", t("Voeding", "Feed"), [
      ["step", stepLabel],
      ["rate", rateLabel],
      ["none", t("Alleen snelheid", "Speed only")],
    ]);
    const z =
      mill && mode !== "none"
        ? num("z", t("Effectieve tanden z", "Effective teeth z"), null, 1, 1000, true)
        : 1;
    const unit = mill ? t("mm/tand", "mm/tooth") : t("mm/omw", "mm/rev");
    const feed =
      mode === "none"
        ? null
        : mode === "rate"
          ? num("vf", rateLabel + " (mm/min)", null)
          : num(mill ? "fz" : "fn", stepLabel + " (" + unit + ")", null);
    const selected =
      !byRpm &&
      choice("compare", t("Machine-instelling", "Machine setting"), [
        ["off", t("Alleen berekening", "Calculation only")],
        ["on", t("Vergelijk toerental", "Compare spindle speed")],
      ]) === "on";
    const setting = selected
      ? num("setting", t("Ingesteld toerental (rpm)", "Set speed (rpm)"), null)
      : null;
    const a = machining(d, speed, byRpm, feed, mode === "rate", z);
    if (a) {
      if (byRpm) add(vcLabel, a.vc, "m/min");
      else add(rpmLabel, a.rpm, "rpm");
      if (mode === "rate" && a.step !== null) add(stepLabel, a.step, unit);
      if (mode === "step" && a.rate !== null) add(rateLabel, a.rate, "mm/min");
      if (setting !== null) {
        const actual = machining(d, setting, true, feed, mode === "rate", z);
        if (!actual) invalid = true;
        else {
          add(
            t("Werkelijke snijsnelheid", "Actual cutting speed"),
            actual.vc >= 0.01 ? Number(actual.vc.toFixed(2)) : actual.vc,
            "m/min",
          );
          if (mode === "step" && actual.rate !== null)
            add(t("Voeding bij instelling", "Feed at setting"), actual.rate, "mm/min");
          if (mode === "rate" && actual.step !== null)
            add(stepLabel + " · " + t("ingesteld", "at setting"), actual.step, unit);
        }
      }
    }
    formula =
      "n = 1000 vc / (π D)" +
      (mode === "none" ? "" : mill ? " · vf = n × z × fz" : " · vf = n × f");
    note = t(
      "Gebruik snijgegevens van de gereedschapsfabrikant voor materiaal en bewerking. Controleer machinegrenzen. De voeding gebruikt het onafgeronde toerental.",
      "Use the tool maker’s cutting data for the material and operation. Check machine limits. Feed uses unrounded spindle speed.",
    );
    diagram = (
      <>
        <circle cx="180" cy="99" r="60" fill={paint("steel")} />
        <circle cx="180" cy="99" r="49" fill={paint("sleeve")} stroke={teal} />
        <circle cx="180" cy="99" r="27" fill={paint("steel")} />
        <path className="bp-axis" d="M92 99H268M180 28V170" />
        <path stroke={teal} markerEnd={paint("arrow")} d="M228 40A76 76 0 0 1 232 155" />
        <path stroke={teal} d="M116 39H67M116 159H67M119 39H236" />
        <path {...dim} d="M75 39V159" />
        <path markerEnd={paint("arrow")} stroke={teal} d="M180 39H298" />
        <g {...labels}>
          <text x="54" y="106">
            D
          </text>
          <text x="278" y="107">
            n
          </text>
          <text x="316" y="44">
            vc
          </text>
        </g>
      </>
    );
  } else if (tool === "bolt-circle") {
    title = t("Steekcirkel", "Bolt circle");
    const chordLabel = t("Koorde tussen buurgaten", "Adjacent centre distance");
    const pcdLabel = t("Steekdiameter", "Pitch circle diameter");
    const inverse =
      choice("solve", solve, [
        ["chord", chordLabel],
        ["pcd", pcdLabel],
      ]) === "pcd";
    const count = num("count", t("Aantal gaten N", "Hole count N"), 6, 2, 360, true);
    const size = inverse
      ? num("chord", chordLabel + " (mm)", 50, 0.001)
      : num("pcd", pcdLabel + " (mm)", 100, 0.001);
    const start = num("start", t("Starthoek (°)", "Start angle (°)"), 0, -360, 360);
    const x = num("x", t("Middelpunt X (mm)", "Centre X (mm)"), 0, -1e6);
    const y = num("y", t("Middelpunt Y (mm)", "Centre Y (mm)"), 0, -1e6);
    const a = boltCircle(count, size, inverse, start, x, y);
    if (a && !invalid) {
      if (inverse) add(pcdLabel, a.pcd, "mm");
      else add(chordLabel, a.chord, "mm");
      add(t("Hoekstap", "Angular pitch"), a.pitch, "°");
      const coord = (v: number) =>
        Number(v.toFixed(6))
          .toString()
          .replace(".", locale === "nl" ? "," : ".");
      xy = [
        t("Nulpunt (0, 0) · middelpunt", "Origin (0, 0) · centre") +
          " X=" +
          coord(x) +
          " mm Y=" +
          coord(y) +
          " mm",
        "X (mm)\tY (mm)",
        ...a.points.map((p) => coord(p.x) + "\t" + coord(p.y)),
      ].join("\n");
      const points = a.points.map((p) => [
        180 + ((p.x - x) * 132) / a.pcd,
        98 - ((p.y - y) * 132) / a.pcd,
      ]);
      rows.push(
        ["#", "°", "X (mm)", "Y (mm)"],
        ...a.points.map((p, i) => [
          String(i + 1),
          coord(Number(p.angle.toFixed(6)) % 360),
          coord(p.x),
          coord(p.y),
        ]),
      );
      diagram = (
        <>
          <circle cx="180" cy="98" r="86" fill={paint("steel")} />
          <circle cx="180" cy="98" r="41" fill={paint("sleeve")} />
          <circle cx="180" cy="98" r="32" fill="var(--bp-base,#10191d)" />
          <circle cx="180" cy="98" r="66" strokeDasharray="9 3 2 3" stroke={teal} />
          <path className="bp-axis" d="M72 98H288M180 0V196" />
          <path stroke={teal} d={"M180 98L" + points[0].join(" ") + "L" + points[1].join(" ")} />
          {points.map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={Math.min(8, 145 / count)}
              fill={i ? "#10191d" : teal}
              strokeWidth={Math.min(1.5, 80 / count)}
            />
          ))}
          <circle cx={points[0][0]} cy={points[0][1]} r="11" stroke={teal} />
          <g {...labels}>
            <text x="305" y="104">
              +X
            </text>
            <text x="80" y="32">
              +Y
            </text>
          </g>
        </>
      );
    }
    formula = "c = PCD × sin(π / N) · R = PCD / 2 · X = X₀ + R cos θ · Y = Y₀ + R sin θ";
    note = t(
      "Gat 1 is gemarkeerd. Tel linksom vanaf +X, met +Y omhoog. De koorde is hart-op-hart. Coördinaten afgerond op zes decimalen. Controleer gatdiameter en randafstand apart.",
      "Hole 1 is highlighted. Count counterclockwise from +X, with +Y up. The chord is centre to centre. Coordinates rounded to six decimal places. Check hole diameter and edge distance separately.",
    );
  } else {
    title = t("Conisch draaien", "Taper turning");
    const large = t("Grote diameter D", "Large diameter D"),
      small = t("Kleine diameter d", "Small diameter d"),
      length = t("Axiale lengte L", "Axial length L"),
      half = t("Halve hoek α", "Half-angle α"),
      full = t("Tophoek 2α", "Included angle 2α");
    const mode = choice("solve", solve, [
      ["angle", t("Hoeken", "Angles")],
      ["large", large],
      ["small", small],
      ["length", length],
    ]);
    const D = mode === "large" ? null : num("large", large + " (mm)", 40);
    const d = mode === "small" ? null : num("small", small + " (mm)", 20, 0);
    const L = mode === "length" ? null : num("length", length + " (mm)", 80);
    const angle =
      mode === "angle"
        ? null
        : choice("angle", known, [
              ["half", half],
              ["full", full],
            ]) === "half"
          ? num("half", half + " (°)", 5, 0.000001, 89.999999)
          : num("full", full + " (°)", 10, 0.000001, 179.999999) / 2;
    const a = taper(D, d, L, angle);
    const carry = (field: "large" | "small" | "length" | "half" | "full") => {
      solvedFields[field] = invalid || !a ? "" : solvedInput(a[field], values.get(field), locale);
    };
    if (mode === "large" || mode === "small" || mode === "length") carry(mode);
    if (mode === "angle" || values.get("angle") === "full") carry("half");
    if (mode === "angle" || values.get("angle") !== "full") carry("full");
    if (a) {
      if (mode === "large") add(large, a.large, "mm");
      if (mode === "small") add(small, a.small, "mm");
      if (mode === "length") add(length, a.length, "mm");
      add(half, a.half, "°");
      add(full, a.full, "°");
      results.push({ label: t("Coniciteit", "Diameter taper"), value: "1 : " + format(a.ratio) });
    } else
      warning = t(
        "Vereist D > d ≥ 0. Controleer lengte en hoek.",
        "Requires D > d ≥ 0. Check length and angle.",
      );
    formula = "tan α = (D − d) / (2 L) · 1 : k → k = L / (D − d)";
    note = t(
      "α is de hoek van het kegelvlak ten opzichte van de as. Controleer het nulpunt van de beitelslede. L is de lengte langs de as.",
      "α measures the cone surface from the axis. Check the compound slide zero reference. L is measured along the axis.",
    );
    diagram = (
      <>
        <path fill={paint("steel")} d="M82 34L278 71V115L82 152Z" />
        <path className="bp-axis" d="M50 93H310M82 34H251" />
        <path
          stroke={teal}
          d="M75 34H38M75 152H38M285 71H322M285 115H322M82 156V185M278 120V185M165 34A83 83 0 0 1 163.56 49.4"
        />
        <path {...dim} d="M45 34V152" />
        <path {...dim} d="M315 71V115" />
        <path {...dim} d="M82 178H278" />
        <g {...labels}>
          <text x="25" y="99">
            D
          </text>
          <text x="335" y="99">
            d
          </text>
          <text x="180" y="169">
            L
          </text>
          <text x="197" y="27">
            α
          </text>
        </g>
      </>
    );
  }
  const valid = !invalid && !warning && results.length > 0;
  return (
    <CalcPanel>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 content-start gap-4 sm:grid-cols-2">{controls}</div>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          {diagram && (
            <figure>
              <svg
                className="tool-blueprint mx-auto block w-full max-w-md text-ink"
                viewBox="0 0 360 196"
                role="img"
                aria-labelledby={id + "-title"}
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
                textAnchor="middle"
                fontSize="19"
              >
                <title id={id + "-title"}>{title}</title>
                <BlueprintPaints id={id} />
                {diagram}
              </svg>
              <figcaption className="text-center font-mono text-xs text-muted">
                {t("Schematisch · niet op schaal", "Schematic · not to scale")}
              </figcaption>
            </figure>
          )}
          {valid ? (
            <ResultGrid items={results} />
          ) : (
            <p role="status" className="mt-4 text-sm">
              {invalid
                ? t("Vul alle velden correct in.", "Complete all fields with valid values.")
                : warning}
            </p>
          )}
          <p className="mt-4 font-mono text-sm text-accent">{formula}</p>
          <p className="mt-3 text-sm text-muted">{note}</p>
          {tool === "machining" && (
            <SourceLink href="https://www.sandvik.coromant.com/en-gb/knowledge/machining-formulas-definitions/milling-formulas-definitions">
              Sandvik Coromant · {t("Frezen", "Milling")}
            </SourceLink>
          )}
          <div className="flex flex-wrap gap-3">
            {valid && (
              <CopyResult
                text={[
                  title,
                  ...inputs,
                  ...results.map((r) => r.label + " = " + r.value),
                  note,
                  ...rows.map((row) => row.join("\t")),
                ].join("\n")}
              />
            )}
            {valid && xy && <CopyResult label={t("Kopieer X/Y", "Copy X/Y")} text={xy} />}
            <CopyLink />
          </div>
        </div>
      </div>
      {valid && rows.length > 0 && (
        <div
          className="mt-6 max-h-96 overflow-auto print:max-h-none"
          role="region"
          aria-label={title + " XY"}
          tabIndex={0}
        >
          <table className="w-full text-right font-mono text-sm">
            <thead className="sticky top-0 bg-surface">
              <tr>
                {rows[0].map((v) => (
                  <th className="p-2" key={v} scope="col">
                    {v}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(1).map((row) => (
                <tr key={row[0]} className="border-t border-border">
                  {row.map((v, i) => (
                    <td key={i} className="p-2">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </CalcPanel>
  );
}
