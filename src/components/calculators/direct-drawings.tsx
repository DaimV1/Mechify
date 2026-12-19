import { useId, type ReactNode } from "react";
import type { BearingLoadType } from "@/lib/calculators/bearing-life";
import type { BoltedJointResult } from "@/lib/calculators/bolted-joint";
import { useLocale } from "@/lib/i18n/locale-context";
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
  children: (hatch: string) => ReactNode;
  rows: Measure[];
  note: string;
  unit: string;
  interactive?: boolean;
}) {
  const pattern = useId();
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
        viewBox="0 0 240 180"
        role={interactive ? "group" : "img"}
        aria-label={title}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <defs>
          <pattern id={pattern} patternUnits="userSpaceOnUse" width="7" height="7">
            <path d="M0 7 7 0" opacity=".45" />
          </pattern>
        </defs>
        {children("url(#" + pattern + ")")}
      </svg>
      <figcaption>
        <b>{title}</b>
        {rows.map(([name, value, symbol, field], i) => {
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
                  style={{ width: (max ? 100 * (value / max) : 0) + "%" }}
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
      {(hatch) => (
        <>
          <path d="M15 61H225V119H15Z" strokeOpacity=".6" />
          <path d="M4 90H236" strokeDasharray="14 4 2 4" opacity=".6" />
          {[0, 180].map((angle) => (
            <g key={angle} transform={"rotate(" + angle + " 120 90)"}>
              <path
                d={
                  ball
                    ? "M72 10H168V26H131Q120 17 109 26H72Z M72 61V45H109Q120 54 131 45H168V61Z"
                    : "M72 10H168V24H72Z M72 61V47H168V61Z"
                }
                fill={hatch}
              />
              <g stroke="var(--direct-key)" fill="var(--direct-key)" fillOpacity=".14">
                {ball ? (
                  <circle cx="120" cy="35.5" r="13.8" />
                ) : (
                  <rect x="85" y="24" width="70" height="23" rx="3" />
                )}
              </g>
            </g>
          ))}
          <path d="M120 3V177" strokeDasharray="9 3 2 3" opacity=".55" />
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
      {(hatch) => (
        <>
          <path d="M105 34H135V170H105Z" />
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} d={"M105 " + (117 + 5 * i) + "l30 -4"} opacity=".65" />
          ))}
          {[0, 180].map((angle) => (
            <g key={angle} transform={"rotate(" + angle + " 120 90)"}>
              <g
                className="direct-plate"
                style={{ transform: open ? "translateY(-6px)" : "translateY(0)" }}
              >
                <path d="M36 44H100V90H36Z M140 44H204V90H140Z" fill={hatch} />
                <path
                  d="M76 44V36H164V44Z M84 36V16L90 12H150L156 16V36Z"
                  fill="var(--direct-base)"
                />
                <path d="M100 13V36M140 13V36" />
                <path
                  d="M36 90H100M140 90H204"
                  strokeWidth="3"
                  stroke={open ? "var(--direct-alert)" : "var(--direct-key)"}
                />
                {!open && (
                  <path
                    d="M64 60V83M58 76L64 83L70 76M176 60V83M170 76L176 83L182 76"
                    strokeWidth="2.5"
                    stroke="var(--direct-key)"
                  />
                )}
              </g>
            </g>
          ))}
          <path d="M120 2V178" strokeDasharray="10 3 2 3" opacity=".65" />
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
      {(hatch) => (
        <>
          <circle
            cx="120"
            cy="90"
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
          <path d="M40 90H200M120 10V170" strokeDasharray="10 4 2 4" opacity=".6" />
          <path
            d="M61 35A81 81 0 0 0 61 145L48 141M61 145L60 131"
            stroke="var(--direct-key)"
            strokeWidth="2"
          />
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
                <path d={`M0 ${-radius}V${radius}`} />
                {radius > 12 && <path d={`M-4 ${8 - radius}l4 -8 4 8M-4 ${radius - 8}l4 8 4 -8`} />}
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
                <path d={`M${-bore} 0H${bore}`} />
                {bore > 12 && <path d={`M${8 - bore} -4l-8 4 8 4M${bore - 8} -4l8 4 -8 4`} />}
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
        </>
      )}
    </Drawing>
  );
}
