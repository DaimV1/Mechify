import { useId, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { threads } from "@/lib/calculators/design-tools";
import { boltLength, type Head, type BoltStack } from "@/lib/calculators/bolt-length";
import { Field, NumInput, SelectInput, SourceLink } from "./calc-ui";
import { BlueprintPaints } from "../blueprint-paints";
import "./shop.css";

function SectionView({ head, blind, label }: { head: Head; blind: boolean; label: string }) {
  const start = head.kind === "pocket" ? 82 : 48;
  const accent = "var(--color-accent)";
  const id = useId();
  const metal = "url(#" + id + "-hatch)";
  return (
    <svg viewBox="0 0 360 236" role="img" aria-label={label} className="tool-blueprint w-full">
      <BlueprintPaints id={id} />
      <g stroke="currentColor" strokeWidth="1.25" fill={metal}>
        {[false, true].map((flip) => (
          <g key={String(flip)} transform={flip ? "translate(360 0) scale(-1 1)" : undefined}>
            <path
              d={
                head.kind === "plain"
                  ? "M72 48H160V146H72Z"
                  : head.kind === "cone"
                    ? "M72 48H134L160 74V146H72Z"
                    : "M72 48H134V82H160V146H72Z"
              }
            />
            {blind ? <path d="M72 146H164V208H180V224H72Z" /> : <path d="M142 146H164V186H142Z" />}
          </g>
        ))}
      </g>
      <g fill={accent} stroke={accent}>
        <path
          d={
            head.kind === "plain"
              ? "M142 18H218V48H142Z"
              : head.kind === "cone"
                ? "M134 48H226L196 78H164Z"
                : "M145 54H215V82H145Z"
          }
        />
        <path d={`M164 ${start}H196V${blind ? 190 : 204}H164Z`} />
      </g>
      <g stroke="var(--color-accent-ink)" strokeWidth="1.5">
        {Array.from({ length: blind ? 7 : 9 }, (_, i) => (
          <path key={i} d={`M164 ${141 + i * 7}l32 -5`} />
        ))}
      </g>
      <g stroke="currentColor" fill="none" className="bp-dims">
        <path d="M62 48H30M62 146H30M40 43V151M36 52l8 -8M36 150l8 -8" />
        <path
          d={`M220 ${start}H320M202 ${blind ? 190 : 204}H320M310 ${start - 5}V${blind ? 195 : 209}M306 ${start + 4}l8 -8M306 ${blind ? 194 : 208}l8 -8`}
        />
      </g>
      <g fill="currentColor" fontSize="18" fontFamily="monospace">
        <text x="17" y="103">
          t
        </text>
        <text x="321" y="131">
          L
        </text>
      </g>
    </svg>
  );
}

export function BoltLength() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => new URLSearchParams(search));
  function change(key: string, v: string) {
    const next = new URLSearchParams(values);
    if (key === "thread") {
      for (const field of [
        "nut",
        "washers",
        "projection",
        "engagement",
        "usable",
        "coneD",
        "headD",
        "height",
        "length",
      ]) {
        next.set(field, "");
      }
    }
    next.set(key, v);
    setValues(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const controls: ReactNode[] = [];
  let valid = true;
  function select(key: string, label: string, options: [string, string][], preset = options[0][0]) {
    const raw = values.get(key) ?? preset;
    const bad = !options.some(([k]) => k === raw);
    if (bad) valid = false;
    controls.push(
      <Field key={key} label={label}>
        <SelectInput
          id={"bolt-length-" + key}
          aria-invalid={bad}
          value={bad ? "" : raw}
          onChange={(v) => change(key, v)}
        >
          {bad && (
            <option disabled value="">
              {t("Kies een optie", "Select an option")}
            </option>
          )}
          {options.map(([k, name]) => (
            <option key={k} value={k}>
              {name}
            </option>
          ))}
        </SelectInput>
      </Field>,
    );
    return raw;
  }
  function num(key: string, label: string, preset: number | "", zero = false) {
    const needsMeasure =
      (values.get("thread") ?? "8") !== "8" && !["t", "angle", "radial", "setback"].includes(key);
    const raw =
      values.get(key) ??
      (needsMeasure ? "" : String(preset).replace(".", locale === "nl" ? "," : "."));
    const v = /^\d+(?:[.,]\d{1,3})?$/.test(raw.trim()) ? Number(raw.replace(",", ".")) : NaN;
    const bad =
      !Number.isFinite(v) || v > 100000 || (!zero && v === 0) || (key === "angle" && v >= 180);
    if (bad) valid = false;
    controls.push(
      <Field key={key} label={label + (key === "angle" ? " (°)" : " (mm)")}>
        <NumInput
          id={"bolt-length-" + key}
          value={raw}
          onChange={(s) => change(key, s)}
          aria-invalid={bad}
          aria-describedby={bad ? "bolt-input-error" : undefined}
        />
      </Field>,
    );
    return v;
  }
  const checking =
    select("solve", t("Bereken", "Calculate"), [
      ["length", t("Benodigde lengte", "Required length")],
      ["check", t("Controleer lengte", "Check existing length")],
    ]) === "check";
  const blind =
    select("joint", t("Verbinding", "Joint"), [
      ["nut", t("Doorsteek met moer", "Through bolt with nut")],
      ["blind", t("Blind tapgat", "Blind tapped hole")],
    ]) === "blind";
  const thread = Number(
    select(
      "thread",
      t("Grove draad", "Coarse thread"),
      threads.map(([d]) => [String(d), "M" + d]),
      "8",
    ),
  );
  const kind = select("head", t("Kop en zitting", "Head and seat"), [
    ["plain", t("Zeskant of cilinder op vlak", "Hex or socket on surface")],
    ["cone", t("Vlakke verzonken kop", "Flush countersunk head")],
    ["pocket", t("Cilinderkop in kamer", "Counterbored socket head")],
  ]);
  const thickness = num("t", t("Totale plaatdikte t", "Total plate stack t"), 20);
  const head: Head =
    kind === "cone"
      ? {
          kind,
          diameter: num("coneD", t("Kop-Ø op bovenvlak", "Head Ø at surface"), 16),
          angle: num("angle", t("Tophoek", "Included angle"), 90),
        }
      : kind === "pocket"
        ? {
            kind,
            diameter: num("headD", t("Kop-Ø", "Head Ø"), 13),
            height: num("height", t("Kophoogte", "Head height"), 8),
            radial: num("radial", t("Radiale speling", "Radial clearance"), 0.5),
            setback: num("setback", t("Kop onder bovenvlak", "Head below surface"), 0, true),
          }
        : { kind: "plain" };
  const joint: BoltStack["joint"] = blind
    ? {
        kind: "blind",
        engagement: num("engagement", t("Minimale ingrijplengte", "Minimum engagement"), 10),
        usable: num("usable", t("Bruikbare draaddiepte", "Usable thread depth"), 15),
      }
    : {
        kind: "nut",
        nut: num("nut", t("Moerhoogte", "Nut height"), 6.5),
        washers: num("washers", t("Ringen samen", "Total washer thickness"), 1.5, true),
        projection: num("projection", t("Minimaal uitsteeksel", "Minimum protrusion"), 2, true),
      };
  const length = checking
    ? num("length", t("Aanwezige lengte L", "Existing length L"), 30)
    : undefined;
  const top = kind === "pocket" ? num("top", t("Bovenplaat", "Top plate"), "") : thickness;
  const candidate = valid ? boltLength({ thread, thickness, head, joint, length }) : null;
  const topError =
    candidate && kind === "pocket" && (top > thickness || candidate.depth >= top - 1e-10);
  const result = topError ? null : candidate;
  const mm = (v: number) =>
    (Math.abs(v) < 1e-10 ? 0 : v).toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
      maximumFractionDigits: 6,
      useGrouping: false,
    }) + " mm";
  const rows: [string, number][] = [];
  if (result) {
    rows.push([t("Minimumlengte L", "Minimum length L"), result.min]);
    if (result.max !== null) rows.push([t("Maximumlengte L", "Maximum length L"), result.max]);
    if (checking)
      rows.push([
        blind
          ? t("Indringing vanaf tapvlak", "Reach into tapped part")
          : t("Uitsteeksel voorbij moer", "Protrusion past nut"),
        result.reach,
      ]);
    rows.push(
      [t("Doorgang Ø · middel", "Clearance Ø · medium"), result.hole],
      [t("Spoed", "Pitch"), result.pitch],
    );
    if (result.depth)
      rows.push(
        [t("Verzinkdiameter", "Recess diameter"), result.diameter],
        [t("Verzinkdiepte", "Recess depth"), result.depth],
      );
  }
  const messages = {
    impossible: t(
      "De gevraagde ingrijplengte overschrijdt de bruikbare diepte. Er is geen passende lengte.",
      "The required engagement exceeds usable depth. No length fits.",
    ),
    short: t("Te kort voor de opgegeven maten.", "Too short for the specified dimensions."),
    deep: t(
      "De bout steekt voorbij de bruikbare diepte.",
      "The bolt extends beyond the usable depth.",
    ),
    within: t("Binnen de opgegeven lengtegrenzen.", "Within the specified length limits."),
  };
  return (
    <div className="shop-grid">
      <section className="shop-panel">
        <h2>{t("Opbouw", "Joint dimensions")}</h2>
        <p className="shop-note">
          {t(
            "Startwaarden zijn een M8-voorbeeld. Bij een andere draad vervallen de boutgebonden maten. Vul de werkelijke maten van je onderdelen in.",
            "Initial values are an M8 example. Changing thread clears bolt-specific dimensions. Enter your actual component dimensions.",
          )}
        </p>
        <div className="shop-fields">{controls}</div>
        <p className="shop-note">
          {blind
            ? t(
                "Meet vanaf het tapvlak. Trek uitloop en benodigde bodemvrijheid vooraf af van de beschikbare diepte.",
                "Measure from the tapped face. Deduct runout and required bottom clearance from available depth first.",
              )
            : t(
                "Tel alle ringen apart van t. Leg ringen bij verzonken koppen alleen onder de moer.",
                "Count washers separately from t. For recessed heads use washers only under the nut.",
              )}
        </p>
      </section>
      <section className="shop-panel">
        <h2>{t("Lengte en zitting", "Length and seat")}</h2>
        {result && (
          <SectionView
            head={head}
            blind={blind}
            label={t(
              "Schematische doorsnede met plaatdikte t en meetbasis van L",
              "Schematic section showing plate thickness t and the datum for L",
            )}
          />
        )}
        <div role="status">
          {result ? (
            <>
              {(checking || result.status !== "within") && (
                <p
                  data-report-result
                  className={result.status === "within" ? "shop-note" : "shop-error"}
                >
                  {messages[result.status]}
                </p>
              )}
              <dl className="shop-results">
                {rows.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{mm(value)}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p id="bolt-input-error" className="shop-error">
              {topError
                ? t(
                    "De bovenplaat mag niet dikker zijn dan de stapel en moet dikker zijn dan de kamerdiepte.",
                    "The top plate cannot exceed the stack and must be thicker than the pocket depth.",
                  )
                : valid
                  ? t(
                      "De kop moet breder zijn dan het doorgangsgat en de verzinking minder diep dan t.",
                      "The head must exceed the clearance hole diameter and the recess must be shallower than t.",
                    )
                  : t(
                      "Controleer de gemarkeerde velden. Gebruik positieve getallen tot 100000 met maximaal drie decimalen en een tophoek onder 180°.",
                      "Check highlighted fields. Use positive values up to 100000 with at most three decimals and an included angle below 180°.",
                    )}
            </p>
          )}
        </div>
        <p className="shop-note">
          {head.kind === "cone"
            ? t(
                "L inclusief kop. Bij een vlakke kop is de verzinkdiepte (kop-Ø − gat-Ø) / (2 × tan(halve tophoek)).",
                "L includes the flush head. Cone depth = (head Ø − hole Ø) / (2 × tan(half included angle)).",
              )
            : head.kind === "pocket"
              ? t(
                  "Meet L vanaf de kamerbodem. Trek de kamerdiepte af van t. Kamer-Ø = kop-Ø + tweemaal de radiale speling.",
                  "Measure L from the pocket floor. Subtract pocket depth from t. Pocket Ø = head Ø + twice the radial clearance.",
                )
              : t("Meet L vanaf de onderkant van de kop.", "Measure L from under the head.")}
        </p>
        <p className="shop-note">
          {t(
            "Nominale geometrie met volledige draad. Controleer draadeinden, toleranties, restwand, verkrijgbare lengtes en sterkte apart. Schets niet op schaal.",
            "Nominal geometry assumes full thread. Check thread ends, tolerances, remaining wall, stock lengths and strength separately. Sketch not to scale.",
          )}
        </p>
        <SourceLink href="https://boltdepot.com/fastener-information/measuring/Measure-Length">
          Bolt Depot · Measuring Fastener Length
        </SourceLink>
      </section>
    </div>
  );
}
