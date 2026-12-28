import { DesignDrawing } from "./design-drawing";
import { useState, type ReactNode, type ComponentProps } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  beamScreen,
  catalogMass,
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
    if (id === "profile-selector" && ["height", "width", "wall", "family"].includes(key))
      next.delete("mass");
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
  let geometry: ComponentProps<typeof DesignDrawing>["geometry"] | undefined;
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
  function num(key: string, label: string, fallback: number | "", zero = false, integer = false) {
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
      geometry = { kind: "stack", terms, last: a.last };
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
    if (reverse && a?.last === 0)
      note =
        t(
          "Er blijft geen tolerantie over voor de laatste maat. ",
          "No tolerance remains for the last dimension. ",
        ) + note;
  } else if (id === "material-weight") {
    const shape = choice("shape", t("Vorm", "Shape"), [
      ["plate", t("Plaat / blok", "Plate / block")],
      ["round", t("As", "Solid round")],
      ["tube", t("Buis", "Round tube")],
      ["box", t("Koker", "Rectangular tube")],
      ["volume", t("Eigen volume", "Custom volume")],
      ["catalog", t("Catalogusmassa", "Catalogue mass")],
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
    if (shape === "catalog") {
      const perMetre = num("perMetre", t("Catalogusmassa (kg/m)", "Catalogue mass (kg/m)"), "");
      const quantity = num("qty", t("Aantal", "Quantity"), 1, false, true);
      const v = byMass
        ? num("mass", t("Totale massa (kg)", "Total mass (kg)"), 10)
        : num("length", t("Lengte per stuk (mm)", "Length per part (mm)"), 1000);
      const a = catalogMass(perMetre, quantity, byMass, v);
      if (a) {
        if (byMass) add(t("Lengte per stuk", "Length per part"), a.length);
        add(t("Totale massa", "Total mass"), a.kg, "kg");
        add(t("Gewichtskracht", "Weight force"), a.weight, "N");
      } else failed = true;
      formula = "m = (kg/m) × L [mm] × n / 1000";
      note = t(
        "Gebruik de massa per meter van het gekozen handelsprofiel. Geen correctie voor bewerkingen.",
        "Use the selected profile’s mass per metre. No allowance for machining.",
      );
    } else {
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
        : num(
            "b",
            round ? t("Buiten-Ø (mm)", "Outer Ø (mm)") : t("Breedte (mm)", "Width (mm)"),
            100,
          );
      const h =
        volume || round
          ? 1
          : num("h", t("Hoogte (mm)", "Height (mm)"), shape === "plate" ? 10 : 50);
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
        if (byMass) results.unshift(...results.splice(1, 1));
        geometry = { kind: "mass", byMass, shape, b, h, wall, quantity, length: a.length };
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
    }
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
      let detail;
      if (cone === "on") {
        const top = num("top", t("Grootste Ø (mm)", "Major Ø (mm)"), nominal * 2);
        const angle = num("angle", t("Tophoek (°)", "Included angle (°)"), 90);
        const depth = countersink(hole, top, angle);
        if (depth) {
          add(t("Verzinkdiepte", "Countersink depth"), depth);
          detail = { top, depth };
        } else
          warning = t(
            "Kies een grotere Ø dan de doorgang en een hoek onder 180°.",
            "Choose a diameter above clearance and angle below 180°.",
          );
      }
      geometry = { kind: "threads", reverse, nominal, drill, hole, cone: detail };
    } else
      warning = t(
        "Geen exacte match in de acht tabelmaten. Controleer de tapboor.",
        "No exact match among the eight listed sizes. Check the tap drill.",
      );
    formula = "n = L/P · h = (D − d)/(2 tan(α/2))";
    note = t(
      "Grove maten M3, M4, M5, M6, M8, M10, M12 en M16. Voor snijtappen, niet voor vormtappen. Controleer tap, materiaal en schroefkop. Geen sterktetoets.",
      "Coarse sizes M3, M4, M5, M6, M8, M10, M12 and M16. For cutting taps only. Check tap, material and screw head. Engagement geometry only.",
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
    const weightOn =
      choice("self", t("Eigengewicht", "Self-weight"), [
        ["off", t("Buiten beschouwing", "Excluded")],
        [
          "on",
          box
            ? t("Eigen massa invoeren", "Enter linear mass")
            : t("Catalogusmassa", "Catalogue mass"),
        ],
      ]) === "on";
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
      reverse
        ? x.size === size
        : (beamScreen(span, e, limit, load, x.i, weightOn ? x.mass : 0)?.deflection ?? Infinity) <=
          limit,
    );
    const width = box ? num("width", t("Breedte (mm)", "Width (mm)"), 50) : 0;
    const height = box ? num("height", t("Verticale hoogte (mm)", "Vertical depth (mm)"), 100) : 0;
    const wall = box ? num("wall", t("Wand (mm)", "Wall (mm)"), 4) : 0;
    const inertia = box ? boxInertia(width, height, wall) : profile?.i;
    const mass = weightOn
      ? box
        ? num("mass", t("Massa per meter (kg/m)", "Linear mass (kg/m)"), "")
        : profile?.mass
      : 0;
    const a = inertia && beamScreen(span, e, limit, load, inertia, mass);
    if (a && a.maxLoad <= 0)
      warning = t(
        "Eigengewicht bereikt of overschrijdt de grens. Geen ruimte voor een extra middenlast.",
        "Self-weight reaches or exceeds the limit. No capacity for an added midspan load.",
      );
    else if (a) {
      if (!reverse) add(t("Vereist I", "Required I"), a.required, "mm⁴");
      if (profile && !box)
        results.unshift({ label: t("Profiel", "Section"), value: family + " " + profile.size });
      add("I", inertia, "mm⁴");
      if (!reverse) add(t("Doorbuiging", "Deflection"), a.deflection);
      add(t("Last bij grens", "Load at limit"), a.maxLoad, "N");
      if (reverse) results.unshift(...results.splice(-1));
      else if (box) results.unshift(...results.splice(2, 1));
      const depth = box ? height : profile!.height;
      const moment = span * ((reverse ? a.maxLoad : load) / 4 + a.weight / 8);
      add(t("Buigspanning", "Bending stress"), (moment * depth) / (2 * inertia), "MPa");
      if (weightOn) {
        add(t("Massa per meter", "Linear mass"), mass!, "kg/m");
        add(t("Eigengewicht totaal", "Total self-weight"), a.weight, "N");
      }
      geometry = {
        kind: "beam",
        reverse,
        family,
        span,
        load: reverse ? a.maxLoad : load,
        deflection: reverse ? limit : a.deflection,
        limit,
        section: box
          ? [width, height, wall].map(fmt).join(" × ") + " mm"
          : family + " " + profile?.size,
        width,
        height,
        wall,
      };
      if (!reverse && a.deflection > limit)
        warning = t("Grens overschreden.", "Deflection limit exceeded.");
    } else
      warning = box
        ? t("Controleer de kokerwand en buitenmaten.", "Check wall and outer dimensions.")
        : t(
            "Geen profiel in de geselecteerde reeks voldoet.",
            "No section in this series meets the limit.",
          );
    formula = "δ = (F + 5W/8)L³/(48EI) · σ = (FL/4 + WL/8)h/(2I)";
    note = t(
      "Vrij opgelegd, middenlast, sterke as voor IPE/HEA t/m 300. Koker met scherpe hoeken. Selectie op kleine doorbuiging. W is het verdeelde eigengewicht (totaal in N, g = 9,80665 m/s²) of nul. Zonder afschuifvervorming. Controleer sterkte, knik en kip apart.",
      "Simply supported, midspan point load, strong axis for IPE/HEA up to 300. Sharp-corner tube. Selection by small deflection. W is distributed self-weight (total in N, g = 9.80665 m/s²) or zero. Excludes shear deformation. Check strength, buckling and lateral torsional stability separately.",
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
    const rod = retract ? num("rod", t("Stang Ø (mm)", "Rod Ø (mm)"), 20) : 0;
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
      add(t("Debiet bij kamerdruk", "Flow at chamber pressure"), a.chamberFlow, "L/min");
      add(t("Vrije lucht per slag", "Free air per stroke"), a.litres, "L");
      add(t("Werkzaam oppervlak", "Effective area"), a.area, "mm²");
      geometry = { kind: "air", bore, rod, retract, stroke, pressure: p };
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
          {valid && geometry && <DesignDrawing geometry={geometry} fmt={fmt} answer={results[0]} />}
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
          {id === "threads" && (
            <Link className="block mt-3 text-accent" to="/calculators/thread-id">
              {t("Fijne draad en andere draadsoorten →", "Fine threads and other series →")}
            </Link>
          )}
          {source && <SourceLink href={source[1]}>{source[0]}</SourceLink>}
          {id === "profile-selector" && source?.[0] === "Eurocode Applied · IPE" && (
            <SourceLink href="https://sections.arcelormittal.com/repository2/Sections/Sections_MB_ArcelorMittal_FR_EN_DE_V2026-3.pdf#page=52">
              ArcelorMittal · IPE (kg/m)
            </SourceLink>
          )}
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
