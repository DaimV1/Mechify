import { useId, type ReactNode } from "react";
import type { BearingLoadType } from "@/lib/calculators/bearing-life";
import type { BoltedJointResult } from "@/lib/calculators/bolted-joint";
import { useLocale } from "@/lib/i18n/locale-context";
import { BlueprintPaints } from "../blueprint-paints";
import { Dimension, DrawingHint } from "./dimension";
import { focusField } from "./focus-field";
import "./direct-drawings.css";

type Measure = [label: string, value: number, symbol?: string, field?: string];
function Drawing({
  title,
  children,
  rows,
  note,
  unit,
  interactive = false,
}: {
  title: string;
  children: (paints: { hatch: string; steel: string; arrow: string }) => ReactNode;
  rows: Measure[];
  note: string;
  unit: string;
  interactive?: boolean;
}) {
  const id = useId();
  const { locale } = useLocale();
  const max = Math.max(...rows.map(([, v]) => v));
  const format = (v: number) =>
    v.toLocaleString(locale === "en" ? "en-GB" : "nl-NL", {
      useGrouping: false,
      maximumSignificantDigits: 6,
      notation: v >= 1e6 || (v > 0 && v < 0.001) ? "scientific" : "standard",
    });
  return (
    <figure className="direct-drawing">
      <svg
        className="tool-blueprint"
        viewBox="0 0 240 180"
        role={interactive ? "group" : "img"}
        aria-label={title}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <BlueprintPaints id={id} />
        {children({
          hatch: `url(#${id}-hatch)`,
          steel: `url(#${id}-steel)`,
          arrow: `url(#${id}-arrow)`,
        })}
      </svg>
      <figcaption>
        <b>{title}</b>
        {rows.map(([name, value, symbol, field], i) => {
          const width = (max ? 100 * (value / max) : 0) + "%";
          const content = (
            <>
              <span>{name}</span>{" "}
              <strong>
                {symbol && symbol + " = "}
                {format(value)} {unit}
              </strong>
            </>
          );
          return (
            <div key={name}>
              {field ? (
                <button
                  className="direct-label direct-edit"
                  type="button"
                  aria-controls={field}
                  onClick={() => focusField(field)}
                >
                  <span className="sr-only">{locale === "nl" ? "Bewerk " : "Edit "}</span>
                  {content}
                </button>
              ) : (
                <div className="direct-label">{content}</div>
              )}
              <div className="direct-scale" aria-hidden="true">
                <div
                  data-width={width}
                  ref={(bar) => {
                    // CSSOM keeps older browsers without typed attr() working under CSP.
                    if (bar) bar.style.width = width;
                  }}
                  className={i === 0 ? "is-key" : ""}
                />
              </div>
            </div>
          );
        })}
        <small>{note}</small>
        <DrawingHint />
      </figcaption>
    </figure>
  );
}

export function BearingDrawing({
  type,
  rating,
  load,
}: {
  type: BearingLoadType;
  rating: number;
  load: number;
}) {
  const nl = useLocale().locale === "nl";
  const ball = type === "ball";
  const title = ball
    ? nl
      ? "Kogellager · p = 3"
      : "Ball bearing · p = 3"
    : nl
      ? "Rollenlager · p = 10/3"
      : "Roller bearing · p = 10/3";
  return (
    <Drawing
      title={title}
      rows={[
        [nl ? "Equivalente last P" : "Equivalent load P", load, undefined, "bearing-life-P"],
        [nl ? "Draaggetal C" : "Load rating C", rating, undefined, "bearing-life-C"],
      ]}
      unit="kN"
      note={
        nl
          ? "Schematische doorsnede. C is een levensduurparameter, geen maximale belasting."
          : "Schematic section. C is a life rating, not a maximum load."
      }
    >
      {({ hatch, steel }) => (
        <>
          <path
            className="bp-profile"
            pathLength="1"
            d="M15 64L18 61H222L225 64V116L222 119H18L15 116Z"
            fill={steel}
          />
          <path className="bp-detail" d="M18 61V119M222 61V119" strokeWidth="1" opacity=".65" />
          <path className="bp-axis" d="M4 90H236" strokeDasharray="14 4 2 4" opacity=".6" />
          {[0, 180].map((angle) => (
            <g key={angle} transform={"rotate(" + angle + " 120 90)"}>
              <path
                className="bp-profile"
                pathLength="1"
                d={
                  ball
                    ? "M72 13L75 10H165L168 13V26H131Q120 17 109 26H72Z M72 58V45H109Q120 54 131 45H168V58L165 61H75L72 58Z"
                    : "M72 13L75 10H165L168 13V24H72Z M72 58V47H168V58L165 61H75L72 58Z"
                }
                fill={hatch}
              />
              <g className="bp-detail" stroke="var(--direct-key)" fill={steel}>
                <path className="bp-axis" d="M62 35.5H178" />
                {ball ? (
                  <circle cx="120" cy="35.5" r="13.8" />
                ) : (
                  <rect x="85" y="24" width="70" height="23" rx="3" />
                )}
              </g>
            </g>
          ))}
          <path className="bp-axis" d="M120 3V177" strokeDasharray="9 3 2 3" opacity=".55" />
        </>
      )}
    </Drawing>
  );
}

export function BoltDrawing({
  size,
  result,
  required,
}: {
  size: string;
  result: BoltedJointResult;
  required: number;
}) {
  const nl = useLocale().locale === "nl";
  const open = result.separated;
  const title =
    size +
    " · " +
    (open
      ? nl
        ? "Klemkracht weggevallen"
        : "Clamping lost"
      : nl
        ? "Contact behouden"
        : "Contact maintained");
  return (
    <Drawing
      title={title}
      unit="kN"
      rows={[
        [nl ? "Restklemkracht" : "Residual clamp", open ? 0 : result.fKR, "F_KR"],
        [nl ? "Minimaal vereist" : "Required minimum", required, "F_Kerf", "bolted-joint-fkreq"],
        [nl ? "Na zetten" : "After settlement", result.fVRest, "F_V − F_Z"],
      ]}
      note={
        open
          ? nl
            ? "Geen drukkracht meer. De getekende spleet is symbolisch."
            : "No compression remains. The gap is symbolic."
          : nl
            ? "Schematisch per bout. Controleer de boutspanning apart."
            : "Schematic per bolt. Check bolt stress separately."
      }
    >
      {({ hatch, steel }) => (
        <>
          <path
            className="bp-profile"
            pathLength="1"
            d="M105 29H135V173L132 176H108L105 173Z"
            fill={steel}
          />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              className="bp-detail"
              key={i}
              d={"M105 " + (117 + 5 * i) + "l30 -4"}
              opacity=".65"
            />
          ))}
          {[0, 180].map((angle) => (
            <g key={angle} transform={"rotate(" + angle + " 120 90)"}>
              <g className={open ? "direct-plate is-open" : "direct-plate"}>
                <path
                  className="bp-profile"
                  pathLength="1"
                  d="M36 44H100V90H36Z M140 44H204V90H140Z"
                  fill={hatch}
                />
                <path
                  d="M76 44V36H164V44Z M84 36V16L90 12H150L156 16V36Z"
                  fill={steel}
                  className="bp-profile"
                  pathLength="1"
                />
                <path
                  className="bp-detail"
                  d="M84 17Q92 12 100 17Q120 9 140 17Q148 12 156 17M100 17V36M140 17V36M79 36V44M161 36V44"
                  strokeWidth="1"
                />
                <path
                  d="M36 90H100M140 90H204"
                  strokeWidth="3"
                  stroke={open ? "var(--direct-alert)" : "var(--direct-key)"}
                />
                {!open && (
                  <path
                    className="bp-dims"
                    d="M64 60V83M58 76L64 83L70 76M176 60V83M170 76L176 83L182 76"
                    strokeWidth="2.5"
                    stroke="var(--direct-key)"
                  />
                )}
              </g>
            </g>
          ))}
          <path className="bp-axis" d="M120 2V178" strokeDasharray="10 3 2 3" opacity=".65" />
        </>
      )}
    </Drawing>
  );
}

export function ShaftDrawing({
  diameter,
  minimum,
  inner,
  selected = true,
}: {
  diameter: number;
  minimum?: number;
  inner?: number;
  selected?: boolean;
}) {
  const nl = useLocale().locale === "nl";
  const sizing = minimum !== undefined;
  const radius = 66 * (diameter / Math.max(diameter, minimum ?? 0));
  const bore = radius * ((inner ?? 0) / diameter);
  const title = sizing
    ? nl
      ? "Massieve as · torsie"
      : "Solid shaft · torsion"
    : nl
      ? "Asdoorsnede · torsie"
      : "Shaft section · torsion";
  return (
    <Drawing
      title={title}
      unit="mm"
      interactive
      rows={
        sizing
          ? selected
            ? [
                [nl ? "Gekozen Ø" : "Selected Ø", diameter, undefined, "shaft-d-check"],
                ["Minimum Ø", minimum],
              ]
            : [["Minimum Ø", minimum]]
          : [
              [nl ? "Buiten Ø D" : "Outside Ø D", diameter, undefined, "shaft-outer"],
              [nl ? "Binnen Ø d" : "Inside Ø d", inner ?? 0, undefined, "shaft-inner"],
            ]
      }
      note={
        sizing && !selected
          ? nl
            ? "Vul een gekozen diameter in om de doorsneden te vergelijken."
            : "Enter a chosen diameter to compare sections."
          : sizing
            ? nl
              ? "Streeplijn = minimale massieve diameter bij zuivere torsie."
              : "Dashed circle = minimum solid diameter in pure torsion."
            : nl
              ? "Concentrische doorsnede. Verhouding volgens invoer."
              : "Concentric section. Diameter ratio follows the inputs."
      }
    >
      {({ hatch, arrow }) => (
        <>
          <circle
            cx="120"
            cy="90"
            className="bp-profile"
            pathLength="1"
            r={radius}
            fill={hatch}
            stroke="var(--direct-key)"
            strokeWidth="2.5"
          />
          {bore > 0 && <circle cx="120" cy="90" r={bore} fill="var(--direct-base)" />}
          {sizing && selected && (
            <circle
              cx="120"
              cy="90"
              r={66 * (minimum / Math.max(diameter, minimum))}
              strokeDasharray="5 4"
              strokeWidth="2"
            />
          )}
          <path
            className="bp-axis"
            d="M40 90H200M120 10V170"
            strokeDasharray="10 4 2 4"
            opacity=".6"
          />
          <path
            className="bp-dims"
            d="M61 35A81 81 0 0 0 61 145L48 141M61 145L60 131"
            stroke="var(--direct-key)"
            strokeWidth="2"
          />
          <g className="bp-dims" stroke="var(--direct-key)">
            <Dimension
              field="shaft-torque"
              label={nl ? "koppel T" : "torque T"}
              hit={[2, 66, 42, 48]}
            >
              <text x="16" y="96" stroke="none" fill="var(--direct-key)" fontSize="18">
                T
              </text>
            </Dimension>
            {selected && (
              <Dimension
                field={sizing ? "shaft-d-check" : "shaft-outer"}
                label={
                  sizing
                    ? nl
                      ? "gekozen diameter D"
                      : "selected diameter D"
                    : nl
                      ? "buitendiameter D"
                      : "outside diameter D"
                }
                hit={[195, 14, 42, 152]}
              >
                <path d={`M120 ${90 - radius}H214M120 ${90 + radius}H214`} opacity=".55" />
                <g transform="translate(207 90)" stroke="var(--direct-key)">
                  <path
                    d={`M0 ${-radius}V${radius}`}
                    markerStart={radius > 12 ? arrow : undefined}
                    markerEnd={radius > 12 ? arrow : undefined}
                  />
                </g>
                <text x="218" y="96" fill="var(--direct-key)" stroke="none" fontSize="18">
                  D
                </text>
              </Dimension>
            )}
            {bore > 0 && (
              <Dimension
                field="shaft-inner"
                label={nl ? "binnendiameter d" : "inside diameter d"}
                hit={[95, 54, 50, 53]}
              >
                <g transform="translate(120 90)" stroke="var(--direct-key)">
                  <path
                    d={`M${-bore} 0H${bore}`}
                    markerStart={bore > 12 ? arrow : undefined}
                    markerEnd={bore > 12 ? arrow : undefined}
                  />
                </g>
                <text
                  x="120"
                  y="79"
                  textAnchor="middle"
                  fill="var(--direct-key)"
                  stroke="var(--direct-base)"
                  paintOrder="stroke"
                  strokeWidth="4"
                  fontSize="18"
                >
                  d
                </text>
              </Dimension>
            )}
          </g>
        </>
      )}
    </Drawing>
  );
}
