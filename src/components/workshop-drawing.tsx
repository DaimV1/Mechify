import { useId } from "react";
import { tx, useLocale } from "@/lib/i18n/locale";
import { BlueprintPaints } from "./blueprint-paints";

type Props =
  | { mode: "threads"; size: string; drill: number; clearance: number; pitch: number }
  | { mode: "keyways"; d: number; b: number; h: number; t1: number; t2: number }
  | {
      mode: "fits";
      d: number;
      fit: string;
      hole: { min: number; max: number };
      shaft: { min: number; max: number };
    };

const teal = "var(--bp-teal, #48e5d0)";
const profile = { className: "bp-profile", pathLength: 1 };

export function WorkshopDrawing(props: Props) {
  const { locale } = useLocale();
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  const arrow = paint("arrow");
  const dim = { stroke: teal, strokeWidth: 1, markerStart: arrow, markerEnd: arrow };
  const labels = { stroke: "none", fill: teal };
  const number = (v: number, precision = 0) =>
    v.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
      minimumFractionDigits: precision,
      maximumFractionDigits: 6,
    });
  const shaft = tx(locale, "As", "Shaft");
  let title;
  let drawing;

  if (props.mode === "threads") {
    const thread = `${props.size} × ${number(props.pitch)}`;
    const tap = tx(locale, "Tapboor", "Tap drill");
    const hole = tx(locale, "Doorgang", "Clearance");
    title = `${thread} · ${tap} Ø${number(props.drill)} · ${hole} Ø${number(props.clearance)}`;
    // Both bores are shown before tapping or assembly.
    drawing = (
      <>
        {[tap, hole].map((label, i) => {
          const r = i ? 38 : 28;
          return (
            <g key={label} transform={`translate(${i ? 298 : 102} 110)`}>
              {[-1, 1].map((side) => (
                <g key={side} transform={`scale(${side} 1)`}>
                  <path
                    {...profile}
                    fill={paint(i ? "hatch" : "sleeve")}
                    d={`M${r} -32 L${r + 5} -37 H78 L82 -33 V33 L78 37 H${r} Z`}
                  />
                  <path d={`M${r} -39 V-65`} stroke={teal} strokeWidth="1" />
                </g>
              ))}
              <path className="bp-axis" d="M0 -46V48" />
              <g className="bp-dims">
                <path {...dim} d={`M${-r} -58 H${r}`} />
                <text {...labels} y="-70">
                  Ø{number(i ? props.clearance : props.drill)}
                </text>
                <text stroke="none" fill="currentColor" y="69">
                  {label}
                </text>
              </g>
            </g>
          );
        })}
        <text {...labels} y="211" x="200">
          {thread}
        </text>
      </>
    );
  } else if (props.mode === "keyways") {
    const key = `${tx(locale, "Spie", "Key")} ${props.b} × ${props.h}`;
    const t1 = `t₁ ${number(props.t1)}`;
    const t2 = `t₂ ${number(props.t2)}`;
    title = `${key} · ${shaft} Ø${number(props.d)} · ${t1} · ${tx(locale, "Naaf", "Hub")} ${t2}`;
    drawing = (
      <>
        <circle {...profile} cx="200" cy="111" r="95" fill={paint("hatch")} />
        <circle {...profile} cx="200" cy="111" r="60" fill={paint("steel")} />
        <path d="M179 80V30H221V80Z" fill="var(--bp-base, #10191d)" />
        <rect
          {...profile}
          x="179"
          y="35"
          width="42"
          height="45"
          rx="3"
          fill={paint("sleeve")}
          stroke={teal}
        />
        <path className="bp-axis" d="M94 111H306M200 6V216" />
        {/* Depths refer to the tangent at the uncut diameter. */}
        <g className="bp-dims" stroke={teal} strokeWidth="1">
          <path d="M80 51H320 M80 80H176 M224 30H320" />
          <path {...dim} d="M88 51V80" />
          <path {...dim} d="M312 30V51" />
          <path markerEnd={arrow} d="M18 167H102L148 141" />
          <path markerEnd={arrow} d="M385 167H300L218 77" />
          <g {...labels}>
            <text x="44" y="40">
              {shaft}
            </text>
            <text x="44" y="72">
              {t1}
            </text>
            <text x="355" y="22">
              {tx(locale, "Naaf", "Hub")}
            </text>
            <text x="355" y="47">
              {t2}
            </text>
            <text x="56" y="158" fontSize="16">
              Ø{number(props.d)}
            </text>
            <text x="393" textAnchor="end" y="201" fontSize="18">
              {key}
            </text>
          </g>
        </g>
      </>
    );
  } else {
    const fit = `Ø${number(props.d)} ${props.fit}`;
    const bore = tx(locale, "Boring", "Bore");
    title = `${fit} · ${bore} ${number(props.hole.min, 3)} – ${number(props.hole.max, 3)} · ${shaft} ${number(props.shaft.min, 3)} – ${number(props.shaft.max, 3)}`;
    drawing = (
      <>
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(0 111) scale(1 ${side})`}>
            <path
              {...profile}
              fill={paint("hatch")}
              d="M92 34V51L95 54H162Q167 54 167 59V65L170 68H193L196 65V34Z"
            />
            <path
              {...profile}
              stroke={teal}
              fill={paint("sleeve")}
              d="M92 34L95 31H201L204 34V43H196V39H92Z"
            />
          </g>
        ))}
        <path
          {...profile}
          fill={paint("steel")}
          d="M18 90L21 87H50Q53 87 53 84V75L56 72H78L81 75V78Q81 80 84 80H226L229 83V139L226 142H84Q81 142 81 144V147L78 150H56L53 147V138Q53 135 50 135H21L18 132Z"
        />
        <path
          className="bp-detail"
          strokeWidth="1"
          d="M21 87V135M53 84V138M56 72V150M78 72V150M81 78V144M226 80V142"
        />
        <g transform="translate(316 111)">
          <circle {...profile} r="68" fill="var(--bp-metal, #19262c)" />
          <circle r="65" />
          <circle r="54" strokeDasharray="5 4" strokeWidth="1" />
          <circle r="43" fill={paint("sleeve")} stroke={teal} />
          <circle r="31" fill={paint("steel")} stroke={teal} />
          <circle r="28" strokeWidth="1" />
        </g>
        <path className="bp-axis" d="M7 111H393M316 32V190" />
        <g className="bp-dims" stroke={teal} strokeWidth="1">
          <path markerEnd={arrow} d="M48 34H112L135 80" />
          <path markerEnd={arrow} d="M26 181H70L101 133" />
          <path markerEnd={arrow} d="M268 34H242L200 80" />
          <g {...labels}>
            <text x="80" y="26">
              {bore}
            </text>
            <text x="48" y="204">
              {shaft}
            </text>
            <text x="236" y="26">
              {fit}
            </text>
          </g>
        </g>
      </>
    );
  }

  const caption = tx(locale, "Niet op schaal", "Not to scale");
  return (
    <figure className="w-full">
      <svg
        key={props.mode}
        className="tool-blueprint mx-auto block w-full max-w-xl text-ink"
        viewBox="0 0 400 224"
        role="img"
        aria-labelledby={id + "-title"}
        stroke="currentColor"
        strokeWidth="1.45"
        fill="none"
        textAnchor="middle"
        fontSize="19"
      >
        <title id={id + "-title"}>{`${title} · mm · ${caption}`}</title>
        <BlueprintPaints id={id} />
        {drawing}
      </svg>
      <figcaption className="mt-1 text-center font-mono text-xs text-muted">
        mm · {caption}
      </figcaption>
    </figure>
  );
}
