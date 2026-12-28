import { useId, type ReactNode } from "react";
import { BlueprintPaints } from "../blueprint-paints";
import { useLocale } from "@/lib/i18n/locale-context";
import { Dimension, DrawingHint } from "./dimension";
import "./design-drawing.css";

type Geometry =
  | { kind: "stack"; terms: { size: number; tolerance: number }[]; last: number }
  | {
      kind: "mass";
      byMass: boolean;
      shape: string;
      b: number;
      h: number;
      wall: number;
      quantity: number;
      length: number;
    }
  | {
      kind: "threads";
      reverse: boolean;
      nominal: number;
      drill: number;
      hole: number;
      cone?: { top: number; depth: number };
    }
  | {
      kind: "beam";
      reverse: boolean;
      family: string;
      span: number;
      load: number;
      deflection: number;
      limit: number;
      section: string;
      width: number;
      height: number;
      wall: number;
    }
  | { kind: "air"; bore: number; rod: number; retract: boolean; stroke: number; pressure: number };

function Measure({
  x,
  end,
  y,
  label,
  from,
}: {
  x: number;
  end: number;
  y: number;
  label: string;
  from?: number;
}) {
  return (
    <g className="design-dim bp-dims">
      <path
        className="design-extension"
        d={`M${x} ${from ?? y - 6}V${y + 6}M${end} ${from ?? y - 6}V${y + 6}`}
      />
      <path d={`M${x} ${y}H${end}`} />
      {end - x > 22 && (
        <path
          fill="var(--accent-dim)"
          stroke="none"
          d={`M${x + 7} ${y - 2.5}l-7 2.5 7 2.5ZM${end - 7} ${y - 2.5}l7 2.5-7 2.5Z`}
        />
      )}
      <text x={(x + end) / 2} y={y - 10}>
        {label}
      </text>
    </g>
  );
}
function Section({
  width,
  height,
  wall,
  round = false,
  hatch,
}: {
  width: number;
  height: number;
  wall: number;
  round?: boolean;
  hatch: string;
}) {
  const scale = Math.min(108 / width, 86 / height);
  const w = width * scale,
    h = height * scale,
    t = wall * scale;
  return (
    <>
      {round ? (
        <>
          <circle r={w / 2} className="bp-profile" pathLength="1" fill={hatch} />
          {t > 0 && <circle r={w / 2 - t} className="design-void" />}
        </>
      ) : (
        <>
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            className="bp-profile"
            pathLength="1"
            fill={hatch}
          />
          {t > 0 && (
            <rect
              x={-w / 2 + t}
              y={-h / 2 + t}
              width={w - 2 * t}
              height={h - 2 * t}
              className="design-void"
            />
          )}
        </>
      )}
      <path className="bp-axis" d="M-65 0H65M0-51V51" />
    </>
  );
}
export function DesignDrawing({
  geometry: g,
  fmt,
  answer,
}: {
  geometry: Geometry;
  fmt: (n: number) => string;
  answer: { label: string; value: string };
}) {
  const id = useId();
  const hatch = `url(#${id}-hatch)`;
  const steel = `url(#${id}-steel)`;
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  let drawing: ReactNode, description: string, title: string;
  let height = 184;
  if (g.kind === "stack") {
    title = t("Maatketen", "Dimension chain");
    let pos = 0;
    const points = [0, ...g.terms.map((v) => (pos += v.size))];
    const min = Math.min(...points),
      range = Math.max(...points) - min;
    const x = (i: number) => (range ? 24 + (172 * (points[i] - min)) / range : 110);
    height = 58 + g.terms.length * 32;
    const labels = g.terms.map(
      ({ size, tolerance }, i) =>
        String.fromCharCode(65 + i) +
        " " +
        (size < 0 ? "−" : "+") +
        fmt(Math.abs(size)) +
        " ±" +
        fmt(i === g.terms.length - 1 ? g.last : tolerance),
    );
    description = labels.join(" / ") + " mm";
    drawing = (
      <>
        {labels.map((label, i) => {
          const a = x(i),
            b = x(i + 1),
            y = 23 + 32 * i,
            dir = Math.sign(b - a);
          return (
            <Dimension
              key={i}
              field={"tolerance-stack-size" + i}
              label={t("Maat ", "Size ") + String.fromCharCode(65 + i)}
              hit={[6, y - 15, 348, 30]}
            >
              <path d={`M${a} ${y}H${b}`} className="design-dim bp-dims" />
              <circle cx={a} cy={y} r={3} className="bp-profile" pathLength="1" fill={steel} />
              {Math.abs(b - a) > 8 && (
                <path
                  d={`M${b - 7 * dir} ${y - 4}L${b} ${y}l${-7 * dir} 4`}
                  className="design-dim bp-dims"
                />
              )}
              <path d={`M${b} ${y}v32`} className="bp-axis" pointerEvents="none" />
              <text
                className="bp-dims"
                x="208"
                y={y + 5}
                textAnchor="start"
                textLength={label.length > 16 ? 144 : undefined}
                lengthAdjust="spacingAndGlyphs"
              >
                {label}
              </text>
            </Dimension>
          );
        })}
        <path d={`M${x(0)} 23V${height - 35}`} className="bp-axis" pointerEvents="none" />
        <Measure
          x={Math.min(x(0), x(points.length - 1))}
          end={Math.max(x(0), x(points.length - 1))}
          y={height - 19}
          label="Δ"
        />
        <text className="bp-dims" x="208" y={height - 14} textAnchor="start">
          Δ = {fmt(pos)} mm
        </text>
      </>
    );
  } else if (g.kind === "mass") {
    const round = g.shape === "round" || g.shape === "tube",
      volume = g.shape === "volume";
    title = volume
      ? t("Volume per stuk", "Volume per part")
      : t("Doorsnede en lengte", "Section and length");
    const b = (round ? "Ø" : "") + fmt(g.b) + (round ? "" : " × " + fmt(g.h));
    description =
      g.quantity +
      " × " +
      (volume
        ? fmt(g.length) + " cm³"
        : b + " × " + fmt(g.length) + " mm" + (g.wall ? " · t = " + fmt(g.wall) + " mm" : ""));
    const width = Math.max(22, (144 * g.length) / (g.length + g.b));
    drawing = volume ? (
      <Dimension
        field={g.byMass ? "material-weight-qty" : "material-weight-volume"}
        label={g.byMass ? t("Aantal", "Quantity") : title}
        hit={[98, 10, 164, 168]}
      >
        <path
          d="M122 44l58-24 58 24v72l-58 24-58-24Z"
          className="bp-profile"
          pathLength="1"
          fill={steel}
        />
        <path d="M122 44l58 24 58-24M180 68v72" className="bp-detail" />
        <path className="bp-axis" d="M122 116l58-24 58 24M180 92V20" />
        <text className="bp-dims" x="180" y="167">
          {g.byMass ? "n = " + g.quantity : fmt(g.length) + " cm³"}
        </text>
      </Dimension>
    ) : (
      <>
        <g transform="translate(83 78)">
          <Section
            hatch={hatch}
            width={g.b}
            height={round ? g.b : g.h}
            round={round}
            wall={g.wall}
          />
        </g>
        <Dimension
          field="material-weight-b"
          label={round ? t("Buiten-Ø", "Outer Ø") : t("Breedte", "Width")}
          hit={[6, 2, 154, 28]}
        >
          <text className="bp-dims" x="83" y="21">
            {(round ? "Ø" : "b = ") + fmt(g.b)}
          </text>
        </Dimension>
        {!round && (
          <Dimension
            field="material-weight-h"
            label={t("Hoogte", "Height")}
            hit={[6, 125, 154, g.wall ? 27 : 38]}
          >
            <text className="bp-dims" x="83" y={g.wall ? 143 : 149}>
              h = {fmt(g.h)}
            </text>
          </Dimension>
        )}
        {g.wall > 0 && (
          <Dimension field="material-weight-wall" label={t("Wand", "Wall")} hit={[6, 153, 154, 29]}>
            <text className="bp-dims" x="83" y="172">
              t = {fmt(g.wall)}
            </text>
          </Dimension>
        )}
        <rect
          x="182"
          y="55"
          width={width}
          height="46"
          className="bp-profile"
          pathLength="1"
          fill={steel}
        />
        <path d="M170 78H340" className="bp-axis" />
        <Dimension
          field={g.byMass ? undefined : "material-weight-length"}
          label={t("Lengte per stuk", "Length per part")}
          hit={[170, 111, 172, 67]}
        >
          <Measure x={182} end={182 + width} from={105} y={142} label="L" />
          <text className="bp-dims" x="254" y="168">
            {fmt(g.length)} mm
          </text>
        </Dimension>
      </>
    );
  } else if (g.kind === "threads") {
    title = t("Tapboor en doorgang", "Tap drill and clearance");
    description =
      "M" +
      g.nominal +
      " · " +
      t("Tapboor", "Tap drill") +
      " Ø" +
      fmt(g.drill) +
      " · " +
      t("Doorgang", "Clearance") +
      " Ø" +
      fmt(g.hole) +
      " mm" +
      (g.cone ? " · h = " + fmt(g.cone.depth) + " mm" : "");
    const k = Math.min(5, 88 / (g.cone?.top ?? g.hole), 60 / (g.cone?.depth || 1));
    drawing = (
      <>
        {[g.drill, g.hole].map((dia, i) => {
          const r = (dia * k) / 2,
            edge = i && g.cone ? (g.cone.top * k) / 2 : r,
            depth = i && g.cone ? g.cone.depth * k : 0;
          return (
            <g key={i} transform={`translate(${i ? 265 : 95} 0)`}>
              <Dimension
                field={
                  i
                    ? g.cone
                      ? "threads-top"
                      : undefined
                    : g.reverse
                      ? undefined
                      : "threads-thread"
                }
                label={i ? t("Grootste Ø", "Major Ø") : t("Grove draad", "Coarse thread")}
                hit={[-79, 3, 158, 33]}
              >
                <text className="bp-dims" y="25">
                  {i
                    ? g.cone
                      ? "Ø" + fmt(g.cone.top)
                      : t("Doorgang", "Clearance")
                    : t("Tapboor", "Tap drill") + " M" + g.nominal}
                </text>
              </Dimension>
              {[-1, 1].map((s) => (
                <path
                  key={s}
                  d={`M${s * edge} 43H${s * 65}V118H${s * r}V${43 + depth}Z`}
                  className="bp-profile"
                  pathLength="1"
                  fill={hatch}
                />
              ))}
              <path className="bp-axis" d="M0 32V130" />
              <Dimension
                field={!i && g.reverse ? "threads-drill" : undefined}
                label={t("Tapboor Ø", "Tap drill Ø")}
                hit={[-66, 130, 132, 46]}
              >
                <Measure x={-r} end={r} from={122} y={157} label={"Ø" + fmt(dia)} />
              </Dimension>
            </g>
          );
        })}
      </>
    );
  } else if (g.kind === "beam") {
    title = t("Middenlast", "Midspan load");
    description =
      g.section +
      " · L = " +
      fmt(g.span) +
      " mm · F = " +
      fmt(g.load) +
      " N · δ = " +
      fmt(g.deflection) +
      " mm";
    const sag = 40 * Math.min(1.3, g.deflection / g.limit);
    drawing = (
      <>
        <Dimension
          field={g.reverse ? undefined : "profile-selector-load"}
          label={t("Middenlast", "Midspan load")}
          hit={[9, 2, 214, 54]}
        >
          <text className="bp-dims" x="116" y="21">
            F = {fmt(g.load)} N
          </text>
          <path d="M116 29V59l-5-9m5 9 5-9" className="design-dim bp-dims" />
        </Dimension>
        <rect
          x="14"
          y="60"
          width="204"
          height="10"
          className="bp-profile"
          pathLength="1"
          fill={steel}
        />
        <g className="bp-detail">
          <path d="M26 70l-10 15h20ZM206 70l-10 15h20ZM12 89H40M192 93H220" />
          <circle cx="200" cy="89" r="3" />
          <circle cx="212" cy="89" r="3" />
        </g>
        <path
          className="design-dim bp-dims"
          d={`M26 70C56 ${70 + sag / 2} 86 ${70 + sag} 116 ${70 + sag}S176 ${70 + sag / 2} 206 70`}
        />
        <Dimension
          field="profile-selector-span"
          label={t("Overspanning", "Span")}
          hit={[9, 130, 213, 50]}
        >
          <Measure x={26} end={206} from={100} y={162} label={"L = " + fmt(g.span)} />
        </Dimension>
        <g transform="translate(286 78)">
          {g.family === "box" ? (
            <Section hatch={hatch} width={g.width} height={g.height} wall={g.wall} />
          ) : (
            <>
              <path
                className="bp-profile"
                pathLength="1"
                fill={hatch}
                d="M-32-43H32V-34H4V34H32V43H-32V34H-4V-34H-32Z"
              />
              <path d="M-48 0H48M0-51V51" className="bp-axis" />
            </>
          )}
        </g>
        <Dimension
          field={g.reverse && g.family !== "box" ? "profile-selector-size" : undefined}
          label={t("Profielmaat", "Section size")}
          hit={[229, 131, 118, 43]}
        >
          <text className="bp-dims" x="286" y="151">
            {g.family === "box" ? t("Koker", "Tube") : g.section}
          </text>
        </Dimension>
      </>
    );
  } else {
    title = g.retract ? t("Intrekken", "Retract") : t("Uitschuiven", "Extend");
    description =
      "Ø" +
      fmt(g.bore) +
      (g.retract ? " / Ø" + fmt(g.rod) : "") +
      " mm · " +
      fmt(g.pressure) +
      " bar · " +
      t("Slag", "Stroke") +
      " " +
      fmt(g.stroke) +
      " mm";
    const h = g.retract ? (72 * g.rod) / g.bore : 26;
    drawing = (
      <>
        <rect
          x="30"
          y="48"
          width="238"
          height="88"
          className="bp-profile"
          pathLength="1"
          fill={hatch}
        />
        <rect x="38" y="56" width="222" height="72" className="design-void" />
        <rect x={g.retract ? 158 : 38} y="56" width="102" height="72" className="design-air" />
        <rect
          x="140"
          y="56"
          width="18"
          height="72"
          className="bp-profile"
          pathLength="1"
          fill={`url(#${id}-sleeve)`}
        />
        <rect
          x="158"
          y={92 - h / 2}
          width="174"
          height={h}
          className="bp-profile"
          pathLength="1"
          fill={steel}
        />
        <g className="bp-detail" strokeWidth="1">
          <path d="M145 56v5h8v-5M145 128v-5h8v5" className="design-void" />
          <path d={`M328 ${92 - h / 2}v${h}`} />
        </g>
        <path d="M20 92H347" className="bp-axis" />
        <path
          d={g.retract ? "M320 27H235l8-5m-8 5 8 5" : "M235 27H320l-8-5m8 5-8 5"}
          className="design-dim bp-dims"
        />
        <Dimension
          field="pneumatic-flow-pressure"
          label={t("Kamerdruk", "Chamber pressure")}
          hit={[20, 5, 176, 35]}
        >
          <text className="bp-dims" x="108" y="29">
            {fmt(g.pressure)} bar
          </text>
        </Dimension>
        <Dimension
          field="pneumatic-flow-stroke"
          label={t("Slag", "Stroke")}
          hit={[54, 140, 252, 42]}
        >
          <Measure
            x={38}
            end={242}
            y={172}
            label={t("Slag", "Stroke") + " " + fmt(g.stroke) + " mm"}
          />
        </Dimension>
      </>
    );
  }
  return (
    <figure className="design-sheet">
      <figcaption>
        {title} · {t("schematisch", "schematic")}
      </figcaption>
      <svg
        viewBox={`0 0 360 ${height}`}
        role="group"
        aria-label={title}
        className="design-view tool-blueprint"
      >
        <BlueprintPaints id={id} />
        {drawing}
      </svg>
      <DrawingHint />
      <div className="design-readout">
        <span role="img" aria-label={title + " · " + description}>
          {description}
        </span>
        <strong>
          {answer.label} · {answer.value}
        </strong>
      </div>
    </figure>
  );
}
