import { useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  beamScreen,
  boxInertia,
  countersink,
  material,
  profiles,
  sectionArea,
  stack,
  strokeFlow,
  threads,
} from "@/lib/calculators/design-tools";
import {
  CalcPanel,
  Field,
  NumInput,
  SelectInput,
  ResultGrid,
  CopyLink,
  CopyResult,
  SourceLink,
} from "./calc-ui";

type Option = [string, string];
type Result = { label: string; value: string };
export function DesignTool({ id }: { id: string }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const fmt = (n: number) =>
    n.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
      useGrouping: false,
      maximumSignificantDigits: 7,
      notation: n !== 0 && (Math.abs(n) < 0.0001 || Math.abs(n) >= 1e8) ? "scientific" : "standard",
    });
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => new URLSearchParams(search));
  function change(key: string, v: string) {
    const next = new URLSearchParams(values);
    next.set(key, v);
    setValues(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const controls: ReactNode[] = [];
  const inputs: string[] = [];
  const results: Result[] = [];
  const calculate = t("Bereken", "Calculate");
  let failed = false;
  let formula: string,
    note: string,
    warning = "",
    source: Option | undefined;
  let sketch: ReactNode;
  function choice(key: string, label: string, options: Option[], fallback = options[0][0]) {
    const raw = values.get(key) ?? fallback;
    const item = options.find(([v]) => v === raw);
    const invalid = !item;
    if (invalid) failed = true;
    const prompt = t("Kies een optie", "Select an option");
    controls.push(
      <Field key={key} label={label}>
        <SelectInput
          id={id + "-" + key}
          value={item ? raw : ""}
          onChange={(v) => change(key, v)}
          aria-invalid={invalid}
          aria-describedby={invalid ? key + "-error" : undefined}
        >
          {invalid && (
            <option value="" disabled>
              {prompt}
            </option>
          )}
          {options.map(([v, name]) => (
            <option key={v} value={v}>
              {name}
            </option>
          ))}
        </SelectInput>
        {invalid && <span id={key + "-error"}>{prompt}</span>}
      </Field>,
    );
    inputs.push(label + " = " + item?.[1]);
    return item ? raw : fallback;
  }
  function num(key: string, label: string, fallback: number, zero = false, integer = false) {
    const raw = values.get(key) ?? String(fallback).replace(".", locale === "nl" ? "," : ".");
    const x = /^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw.trim())
      ? Number(raw.replace(",", "."))
      : NaN;
    const invalid =
      !Number.isFinite(x) ||
      x > 1e12 ||
      x < (zero ? 0 : 1e-9) ||
      (integer && !Number.isSafeInteger(x));
    const help = integer
      ? t("Positief geheel getal", "Positive integer")
      : zero
        ? t("Minimaal 0", "At least 0")
        : t("Positieve waarde", "Positive value");
    if (invalid) failed = true;
    inputs.push(label + " = " + raw);
    controls.push(
      <Field label={label} key={key}>
        <NumInput
          id={id + "-" + key}
          value={raw}
          onChange={(v) => change(key, v)}
          aria-invalid={invalid}
          aria-describedby={invalid ? key + "-error" : undefined}
        />
        {invalid && (
          <span id={key + "-error"}>
            {help} ({zero ? "0" : "10⁻⁹"} … 10¹²)
          </span>
        )}
      </Field>,
    );
    return x;
  }
  function add(label: string, n: number, unit = "mm") {
    if (!Number.isFinite(n)) failed = true;
    results.push({ label, value: fmt(n) + (unit ? " " + unit : "") });
  }
  const bar = (w: number, h: number) => (
    <rect x={150 - w / 2} y={52 - h / 2} width={w} height={h} />
  );
  if (id === "tolerance-stack") {
    const reverse =
      choice("solve", calculate, [
        ["gap", t("Sluitmaat", "Closing dimension")],
        ["budget", t("Laatste tolerantie", "Last tolerance")],
      ]) === "budget";
    const count = Number(
      choice(
        "count",
        t("Aantal maten", "Number of dimensions"),
        [2, 3, 4, 5, 6].map((n) => [String(n), String(n)]),
        "3",
      ),
    );
    const limit = reverse
      ? num("budget", t("Totale grens ± (mm)", "Overall limit ± (mm)"), 0.3, true)
      : undefined;
    const terms = Array.from({ length: count }, (_, i) => {
      const letter = String.fromCharCode(65 + i);
      const sign = choice(
        "sign" + i,
        letter + " · " + t("Richting", "Direction"),
        [
          ["+", "+ " + t("Optellen", "Add")],
          ["-", "− " + t("Aftrekken", "Subtract")],
        ],
        i ? "-" : "+",
      );
      const size = num("size" + i, letter + " (mm)", i ? 20 : 50, true);
      const tolerance =
        reverse && i === count - 1 ? 0 : num("tol" + i, letter + " ± (mm)", 0.1, true);
      return { size: sign === "-" ? -size : size, tolerance };
    });
    const a = stack(terms, limit);
    if (a) {
      if (reverse) add(t("Beschikbaar ±", "Remaining ±"), a.last);
      add(t("Nominaal", "Nominal"), a.nominal);
      add("Worst case ±", a.worst);
      add(t("Minimum", "Minimum"), a.min);
      add(t("Maximum", "Maximum"), a.max);
      add("RSS ±", a.rss);
      sketch = terms.map(({ size }, i) => (
        <g key={i} transform={"translate(" + (20 + (i * 260) / count) + " 34)"}>
          <rect width={260 / count - 4} height="36" />
          <text x={130 / count - 2} y="23">
            {(size < 0 ? "−" : "+") + String.fromCharCode(65 + i)}
          </text>
        </g>
      ));
    } else
      warning = t(
        "De overige toleranties overschrijden het budget.",
        "The other tolerances exceed the budget.",
      );
    formula = "Δ = Σ(±Lᵢ) · T = Σtᵢ · RSS = √Σtᵢ²";
    note = t(
      "Lineaire keten, symmetrische toleranties. RSS veronderstelt onafhankelijke, gecentreerde afwijkingen met dezelfde σ-factor. Gebruik worst case voor gegarandeerde grenzen.",
      "Linear stack with symmetric tolerances. RSS assumes independent centred variations at equal sigma multiples. Use worst case for guaranteed limits.",
    );
  } else if (id === "material-weight") {
    const shape = choice("shape", t("Vorm", "Shape"), [
      ["plate", t("Plaat / blok", "Plate / block")],
      ["round", t("As", "Solid round")],
      ["tube", t("Buis", "Round tube")],
      ["box", t("Koker", "Rectangular tube")],
      ["volume", t("Eigen volume", "Custom volume")],
    ]);
    const volume = shape === "volume";
    const byMass =
      choice("solve", calculate, [
        ["mass", t("Massa", "Mass")],
        [
          "dimension",
          volume
            ? t("Volume per stuk", "Volume per part")
            : t("Lengte per stuk", "Length per part"),
        ],
      ]) === "dimension";
    const preset = choice("material", t("Materiaal · kg/m³", "Material · kg/m³"), [
      ["7850", t("Staal", "Steel") + " · 7850"],
      ["2700", t("Aluminium", "Aluminium") + " · 2700"],
      ["8000", t("RVS", "Stainless steel") + " · 8000"],
      ["custom", t("Eigen waarde", "Custom")],
    ]);
    const density =
      preset === "custom"
        ? num("density", t("Dichtheid (kg/m³)", "Density (kg/m³)"), 7850)
        : Number(preset);
    const round = shape === "round" || shape === "tube";
    const b = volume
      ? 1
      : num("b", round ? t("Buiten-Ø (mm)", "Outer Ø (mm)") : t("Breedte (mm)", "Width (mm)"), 100);
    const h =
      volume || round ? 1 : num("h", t("Hoogte (mm)", "Height (mm)"), shape === "plate" ? 10 : 50);
    const wall =
      shape === "tube" || shape === "box" ? num("wall", t("Wand (mm)", "Wall (mm)"), 3) : 0;
    const quantity = num("qty", t("Aantal", "Quantity"), 1, false, true);
    const v = byMass
      ? num("mass", t("Totale massa (kg)", "Total mass (kg)"), 10)
      : volume
        ? num("volume", t("Volume per stuk (cm³)", "Volume per part (cm³)"), 1000)
        : num("length", t("Lengte per stuk (mm)", "Length per part (mm)"), 1000);
    const area = volume ? 1000 : sectionArea(shape, b, h, wall);
    const a = area && material(area, density, quantity, byMass, v);
    if (a) {
      add(t("Totale massa", "Total mass"), a.kg, "kg");
      if (byMass)
        add(
          volume
            ? t("Volume per stuk", "Volume per part")
            : t("Lengte per stuk", "Length per part"),
          a.length,
          volume ? "cm³" : "mm",
        );
      add(t("Gewichtskracht", "Weight force"), a.weight, "N");
      add(t("Totaal volume", "Total volume"), a.volume / 1000, "cm³");
      if (!volume) add(t("Doorsnede", "Section area"), area, "mm²");
      const k = Math.min(244 / b, 80 / h);
      sketch = volume ? (
        <text x="150" y="58">
          {fmt(a.volume / 1000)} cm³
        </text>
      ) : round ? (
        <>
          <circle cx="150" cy="52" r="40" />
          {wall > 0 && (
            <circle
              cx="150"
              cy="52"
              r={40 * (1 - (2 * wall) / b)}
              fill="var(--color-bg)"
              fillOpacity="1"
            />
          )}
        </>
      ) : (
        <>
          {bar(b * k, h * k)}
          {wall > 0 && (
            <g fill="var(--color-bg)" fillOpacity="1">
              {bar((b - 2 * wall) * k, (h - 2 * wall) * k)}
            </g>
          )}
        </>
      );
    } else
      warning = t(
        "Twee keer de wanddikte moet kleiner zijn dan elke buitenmaat.",
        "Twice the wall must be smaller than each outer dimension.",
      );
    formula = "m = ρV · F = m × 9.80665 m/s²";
    note = t(
      "Indicatieve dichtheden. Controleer de legering en werkelijke afmetingen. Scherpe hoeken, geen uitsparingen.",
      "Approximate densities. Check alloy and actual dimensions. Sharp corners, no cut-outs.",
    );
  } else if (id === "threads") {
    const reverse =
      choice("solve", t("Zoeken op", "Look up by"), [
        ["thread", t("Draad", "Thread")],
        ["drill", t("Tapboor", "Tap drill")],
      ]) === "drill";
    const d = reverse
      ? num("drill", t("Tapboor Ø (mm)", "Tap drill Ø (mm)"), 6.8)
      : Number(
          choice(
            "thread",
            t("Grove draad", "Coarse thread"),
            threads.map(([x]) => [String(x), "M" + x]),
            "8",
          ),
        );
    const row = threads.find((r) => r[reverse ? 2 : 0] === d);
    if (row) {
      const [nominal, pitch, drill, hole] = row;
      const length = num(
        "engagement",
        t("Volle ingrijplengte (mm)", "Full engagement length (mm)"),
        10,
      );
      results.push({
        label: t("Schroefdraad", "Thread"),
        value: "M" + nominal + " × " + fmt(pitch),
      });
      add(t("Tapboor Ø", "Tap drill Ø"), drill);
      add(t("Doorgang Ø · middel", "Clearance Ø · medium"), hole);
      add(t("Ingrijplengte in gangen", "Engaged pitches"), length / pitch, "");
      const cone = choice("cone", t("Verzinking in doorgang", "Clearance countersink"), [
        ["off", t("Geen", "None")],
        ["on", t("Bereken diepte", "Calculate depth")],
      ]);
      if (cone === "on") {
        const top = num("top", t("Grootste Ø (mm)", "Major Ø (mm)"), nominal * 2);
        const angle = num("angle", t("Tophoek (°)", "Included angle (°)"), 90);
        const depth = countersink(hole, top, angle);
        if (depth) add(t("Verzinkdiepte", "Countersink depth"), depth);
        else
          warning = t(
            "Kies een grotere Ø dan de doorgang en een hoek onder 180°.",
            "Choose a diameter above clearance and angle below 180°.",
          );
      }
      sketch = (
        <>
          {[drill, hole].map((x, i) => (
            <g transform={"translate(" + (i ? 210 : 90) + " 42)"} key={i}>
              <circle r={(32 * x) / hole} />
              <text y="53">Ø{fmt(x)}</text>
            </g>
          ))}
        </>
      );
    } else
      warning = t(
        "Geen exacte match in de acht tabelmaten. Controleer de tapboor.",
        "No exact match among the eight listed sizes. Check the tap drill.",
      );
    formula = "n = L/P · h = (D − d)/(2 tan(α/2))";
    note = t(
      "Acht grove maten M3–M16. Voor snijtappen, niet voor vormtappen. Controleer tap, materiaal en schroefkop. Geen sterktetoets.",
      "Eight coarse sizes M3–M16. For cutting taps only. Check tap, material and screw head. Engagement geometry only.",
    );
    source = ["ARNELL · M3–M16", "https://b2b.arnell.de/en/lp/tap-drill-size-chart-metric"];
  } else if (id === "profile-selector") {
    const family = choice("family", t("Profielreeks", "Profile family"), [
      ["IPE", "IPE"],
      ["HEA", "HEA"],
      ["box", t("Koker", "Rectangular tube")],
    ]);
    const box = family === "box";
    const reverse =
      choice("solve", calculate, [
        ["section", box ? t("Doorbuiging", "Deflection") : t("Profiel", "Section")],
        ["load", t("Last bij grens", "Load at limit")],
      ]) === "load";
    const span = num("span", t("Overspanning (mm)", "Span (mm)"), 3000);
    const e = num("e", t("E-modulus (N/mm²)", "Young’s modulus (N/mm²)"), 210000);
    const limit = num("limit", t("Doorbuigingsgrens (mm)", "Deflection limit (mm)"), 2);
    const load = reverse ? 1 : num("load", t("Middenlast (N)", "Midspan load (N)"), 3000);
    const entries = family === "HEA" ? profiles.HEA : profiles.IPE;
    const target = beamScreen(span, e, limit, load, 1);
    if (!reverse && target) add(t("Vereist I", "Required I"), target.required, "mm⁴");
    const size =
      reverse && !box
        ? Number(
            choice(
              "size",
              t("Maat", "Size"),
              entries.map((x) => [String(x.size), family + " " + x.size]),
            ),
          )
        : 0;
    const profile = entries.find((x) =>
      reverse ? x.size === size : x.i >= (target?.required ?? Infinity),
    );
    const inertia = box
      ? boxInertia(
          num("width", t("Breedte (mm)", "Width (mm)"), 50),
          num("height", t("Verticale hoogte (mm)", "Vertical depth (mm)"), 100),
          num("wall", t("Wand (mm)", "Wall (mm)"), 4),
        )
      : profile?.i;
    const a = inertia && beamScreen(span, e, limit, load, inertia);
    if (a) {
      if (profile && !box)
        results.unshift({ label: t("Profiel", "Section"), value: family + " " + profile.size });
      add("I", inertia, "mm⁴");
      if (!reverse) add(t("Doorbuiging", "Deflection"), a.deflection);
      add(t("Last bij grens", "Load at limit"), a.maxLoad, "N");
      if (!reverse && a.deflection > limit)
        warning = t("Grens overschreden.", "Deflection limit exceeded.");
    } else
      warning = box
        ? t("Controleer de kokerwand en buitenmaten.", "Check wall and outer dimensions.")
        : t(
            "Geen profiel in de geselecteerde reeks voldoet.",
            "No section in this series meets the limit.",
          );
    sketch = (
      <>
        <path
          d="M22 55H278 M35 55l-12 19h24Z M265 55l-12 19h24Z M150 8V48l-8-10m8 10 8-10 M35 55 Q150 104 265 55"
          fill="none"
        />
        <text x="171" y="24">
          F
        </text>
      </>
    );
    formula = "δ = FL³/(48EI)";
    note = t(
      "Vrij opgelegd, middenlast, sterke as voor IPE/HEA t/m 300. Koker met scherpe hoeken. Kleine doorbuiging, zonder eigengewicht of afschuifvervorming. Toets sterkte en stabiliteit apart.",
      "Simply supported, midspan point load, strong axis for IPE/HEA up to 300. Sharp-corner tube. Small deflection, excluding self-weight and shear deformation. Check strength and stability separately.",
    );
    if (!box)
      source =
        family === "HEA"
          ? [
              "terra infrastructure · HEA",
              "https://www.agd-equipment.co.uk/images/pdf/2024_02_06_tD_Profiles_EN_oR.pdf#page=39",
            ]
          : [
              "Eurocode Applied · IPE",
              "https://eurocodeapplied.com/design/en1993/ipe-hea-heb-hem-design-properties",
            ];
  } else if (id === "pneumatic-flow") {
    const flow = t("Vrije lucht (L/min)", "Free air (L/min)");
    const speed = t("Snelheid (mm/s)", "Speed (mm/s)");
    const mode = choice("solve", calculate, [
      ["flow", flow + " · " + t("uit snelheid", "from speed")],
      ["time", flow + " · " + t("uit slagtijd", "from time")],
      ["speed", speed],
      ["duration", t("Slagtijd", "Stroke time")],
    ]);
    const retract =
      choice("direction", t("Richting", "Direction"), [
        ["extend", t("Uit", "Extend")],
        ["retract", t("In", "Retract")],
      ]) === "retract";
    const bore = num("bore", t("Boring (mm)", "Bore (mm)"), 50);
    const rod = num("rod", t("Stang Ø (mm)", "Rod Ø (mm)"), 20);
    const stroke = num("stroke", t("Slag (mm)", "Stroke (mm)"), 200);
    const p = num("pressure", t("Kamerdruk (bar overdruk)", "Chamber pressure (bar gauge)"), 6);
    const a = strokeFlow(
      bore,
      rod,
      retract,
      stroke,
      p,
      mode === "flow" || mode === "time" ? mode : "speed",
      mode === "flow"
        ? num("speed", speed, 250)
        : mode === "time"
          ? num("time", t("Slagtijd (s)", "Stroke time (s)"), 0.8)
          : num("flow", flow, 150),
    );
    if (a) {
      add(t("Vrije lucht", "Free air"), a.flow, "L/min");
      add(t("Snelheid", "Speed"), a.speed, "mm/s");
      add(t("Slagtijd", "Stroke time"), a.time, "s");
      if (mode === "duration") results.unshift(...results.splice(2, 1));
      if (mode === "speed") results.unshift(...results.splice(1, 1));
      add(t("Vrije lucht per slag", "Free air per stroke"), a.litres, "L");
      add(t("Werkzaam oppervlak", "Effective area"), a.area, "mm²");
      const h = (64 * rod) / bore;
      sketch = (
        <>
          <rect x="34" y="20" width="192" height="64" fill="none" />
          <rect x={retract ? 138 : 34} y="20" width="88" height="64" />
          <rect x="122" y="20" width="16" height="64" />
          <rect
            x="138"
            y={52 - h / 2}
            width="138"
            height={h}
            fill="var(--color-bg)"
            fillOpacity="1"
          />
          <text x={retract ? 248 : 76} y="14">
            {retract ? "←" : "→"}
          </text>
        </>
      );
    } else
      warning = t(
        "De stang moet kleiner zijn dan de boring.",
        "Rod diameter must be smaller than bore.",
      );
    formula = "V [L] = A [mm²] × L [mm] × (1 + p / 1.013) × 10⁻⁶ · Q [L/min] = 60V/t [s] · v = L/t";
    note = t(
      "Vrije lucht bij 1,013 bar absoluut en gelijke temperatuur. Constante kamerdruk en snelheid. Exclusief tegendruk, dode ruimte, lekkage en ventielverliezen. Controleer belasting en ventiel apart.",
      "Free air at 1.013 bar absolute and equal temperature. Constant chamber pressure and speed. Excludes back pressure, dead volume, leakage and valve losses. Check load and valve separately.",
    );
  } else return null;
  const valid = !failed && (!warning || id === "profile-selector");
  return (
    <CalcPanel>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 content-start gap-4 sm:grid-cols-2">{controls}</div>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          {valid && sketch && (
            <svg
              viewBox="0 0 300 104"
              aria-hidden="true"
              className="mx-auto w-full max-w-96 text-accent"
              fill="currentColor"
              fillOpacity=".15"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <g
                textAnchor="middle"
                className="[&_text]:fill-current [&_text]:[fill-opacity:1] [&_text]:stroke-none"
              >
                {sketch}
              </g>
            </svg>
          )}
          {failed || warning ? (
            <p role="alert" className="mt-3 text-sm text-ink">
              {failed
                ? t("Controleer de gemarkeerde invoer.", "Check the highlighted inputs.")
                : warning}
            </p>
          ) : null}
          {valid && results.length > 0 && <ResultGrid items={results} />}
          <p className="mt-4 font-mono text-sm text-accent">{formula}</p>
          <p className="mt-3 text-sm text-muted">{note}</p>
          {source && <SourceLink href={source[1]}>{source[0]}</SourceLink>}
          <div className="flex flex-wrap gap-3">
            {valid && results.length > 0 && (
              <CopyResult
                text={[
                  id,
                  ...inputs,
                  ...results.map((x) => x.label + " = " + x.value),
                  warning,
                  formula,
                  note,
                  source?.[1],
                ]
                  .filter(Boolean)
                  .join("\n")}
              />
            )}
            <CopyLink />
          </div>
        </div>
      </div>
    </CalcPanel>
  );
}
