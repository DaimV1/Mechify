import { useId } from "react";
import { BlueprintPaints } from "./blueprint-paints";
import type { Values } from "@/lib/calculators/drive";
import { tx, useLocale } from "@/lib/i18n/locale";
export function CalculationVisual({ kind, values }: { kind: string; values: Values }) {
  const id = useId();
  const teal = "var(--bp-teal, #48e5d0)";
  const steel = `url(#${id}-steel)`;
  const hatch = `url(#${id}-hatch)`;
  const arrow = `url(#${id}-arrow)`;
  const { locale } = useLocale();
  // Keep the entered precision, including trailing zeros and scientific notation.
  const label = (key: string) => values[key].trim().replace(/[.,]/, locale === "nl" ? "," : ".");
  const n = (key: string, fallback: number) => {
    const v = Number(values[key]?.replace(",", "."));
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  if (kind === "force") {
    const piston = label("diameter"),
      rod = label("rod");
    const D = n("diameter", 50),
      d = n("rod", 20),
      h = Math.max(20, Math.min(100, D)),
      rh = Math.max(4, Math.min(h - 6, D ? (d / D) * h : 4));
    return (
      <figure className="live-schematic">
        <svg
          className="tool-blueprint"
          viewBox="0 0 460 180"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.5"
          strokeLinejoin="round"
          role="img"
          aria-label={tx(
            locale,
            `Cilinderdoorsnede: zuiger ${piston} mm, stang ${rod} mm`,
            `Cylinder cross-section: piston ${piston} mm, rod ${rod} mm`,
          )}
        >
          <BlueprintPaints id={id} />
          <g transform="translate(0 90)">
            <path
              className="bp-profile"
              pathLength="1"
              d={`M80 ${-h / 2 - 9}h20v${h + 18}H80Z`}
              fill={hatch}
            />
            <rect x="100" y={-h / 2} width="116" height={h} fill={teal} fillOpacity=".12" />
            <path
              className="bp-profile"
              pathLength="1"
              d={`M228 ${-rh / 2}H411l2 2v${rh - 4}l-2 2H228Z`}
              fill={steel}
            />
            <path
              className="bp-profile"
              pathLength="1"
              d={`M216 ${-h / 2}h14v${h}h-14Z`}
              stroke={teal}
              fill={`url(#${id}-sleeve)`}
            />
            {[-1, 1].map((side) => (
              <g key={side} transform={`scale(1 ${side})`}>
                <path
                  className="bp-profile"
                  pathLength="1"
                  fill={hatch}
                  d={`M100 ${h / 2}H330V${rh / 2}H350V${h / 2 + 7}l-2 2H100Z`}
                />
                <path
                  className="bp-detail"
                  d={`M330 ${h / 2}v9M335 ${rh / 2}v3h6v-3Z`}
                  fill={teal}
                />
              </g>
            ))}
            <path className="bp-axis" d="M66 0H427" />
            <g className="bp-dims" stroke={teal}>
              <path d={`M54 ${-h / 2}H80M54 ${h / 2}H80`} />
              <path d={`M60 ${-h / 2}v${h}`} markerStart={arrow} markerEnd={arrow} />
              <path d={`M381 ${rh / 2}V65H365`} markerStart={arrow} />
              <path d={`M155 -75V${6 - h / 2}`} markerEnd={arrow} />
              <g stroke="none" fill={teal} fontSize="16">
                <text transform="translate(46 0) rotate(-90)" textAnchor="middle">
                  Ø {piston} mm
                </text>
                <text x="164" y="-68">
                  {label("pressure")} bar
                </text>
                <text x="357" y="77" textAnchor="end">
                  {tx(locale, "Stang", "Rod")} Ø {rod} mm
                </text>
              </g>
            </g>
          </g>
        </svg>
        <figcaption>
          {tx(
            locale,
            `Doorsnede · verhoudingen begrensd voor leesbaarheid · krachtfactor ${label("efficiency")}%`,
            `Cross-section · proportions clamped for readability · force factor ${label("efficiency")}%`,
          )}
        </figcaption>
      </figure>
    );
  }
  const ratio = n("ratio", 10),
    radius = Math.min(56, Math.max(22, 32 * Math.sqrt(ratio)));
  // External common tangents of the schematic pulleys, 200 drawing units apart.
  const sin = (radius - 32) / 200;
  const cos = Math.sqrt(1 - sin * sin);
  return (
    <figure className="live-schematic">
      <svg
        className="tool-blueprint"
        viewBox="0 0 460 180"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
        role="img"
        aria-label={
          kind === "ratio"
            ? tx(
                locale,
                `Overbrenging met verhouding ${label("ratio")}`,
                `Transmission with ratio ${label("ratio")}`,
              )
            : tx(
                locale,
                "Mechanisch asvermogen, koppel en toerental",
                "Mechanical shaft power, torque and speed",
              )
        }
      >
        <BlueprintPaints id={id} />
        {kind === "ratio" ? (
          <g transform="translate(0 78)">
            {[1, -1].map((side) => (
              <path
                className="bp-detail"
                key={side}
                d={`M${125 - 32 * sin} ${side * 32 * cos}L${325 - radius * sin} ${side * radius * cos}`}
                stroke={teal}
                strokeWidth="2"
              />
            ))}
            {[32, radius].map((r, i) => (
              <g key={i} transform={`translate(${125 + i * 200} 0)`}>
                <circle
                  className="bp-profile"
                  pathLength="1"
                  r={r}
                  fill={steel}
                  stroke={teal}
                  strokeWidth="2"
                />
                <g className="bp-detail">
                  <circle r={r - 4} strokeWidth="1" />
                  <circle r="14" fill={hatch} />
                  <circle r="8" fill="var(--bp-base, #10191d)" />
                  <path className="bp-axis" d={`M0 ${-r - 10}V${r + 10}`} />
                </g>
              </g>
            ))}
            <path className="bp-axis" d="M42 0H416" />
            <path
              className="bp-dims"
              d="M82 -12A45 45 0 0 1 124 -45"
              stroke={teal}
              markerEnd={arrow}
            />
          </g>
        ) : (
          <g transform="translate(230 78)">
            {[-1, 1].map((side) => (
              <g key={side} transform={`scale(${side} 1)`}>
                <path
                  className="bp-profile"
                  pathLength="1"
                  fill={steel}
                  d="M0 -50L3 -53H21L24 -50V-35Q24 -30 29 -30H81L84 -27V-18H173L176 -15V15L173 18H84V27L81 30H29Q24 30 24 35V50L21 53H3L0 50Z"
                />
                <g className="bp-detail" strokeWidth="1">
                  <path d="M21 -53V53M24 -35V35M81 -30V30M84 -18V18M173 -18V18" />
                  <rect
                    x="119"
                    y="-5"
                    width="40"
                    height="10"
                    rx="5"
                    fill="var(--bp-base, #10191d)"
                  />
                  <path d="M0 -11H84M0 11H84" strokeDasharray="5 4" />
                </g>
              </g>
            ))}
            {[-43, 43].map((y) => (
              <g key={y} className="bp-detail" transform={`translate(0 ${y})`} fill={steel}>
                <path d="M-24 -4H38V4H-24ZM-24 -8H-33L-35 -6V6L-33 8H-24ZM24 -8H34V8H24Z" />
                <path className="bp-axis" d="M-46 0H46" />
              </g>
            ))}
            <path className="bp-axis" d="M-193 0H193" />
            <g className="bp-dims" stroke={teal} strokeWidth="2">
              <path d="M-124 27A18 43 0 1 1 -126 -31" markerEnd={arrow} />
              <path d="M138 27A18 43 0 1 1 136 -31" markerEnd={arrow} />
            </g>
          </g>
        )}
        <g className="bp-dims" textAnchor="middle" fill={teal} stroke="none" fontSize="17">
          <text x="125" y="165">
            {kind === "ratio" ? tx(locale, "INGANG", "INPUT") : tx(locale, "KOPPEL T", "TORQUE T")}
          </text>
          <text x="325" y="165">
            {kind === "ratio" ? `i = ${label("ratio")}` : tx(locale, "TOERENTAL n", "SPEED n")}
          </text>
        </g>
      </svg>
      <figcaption>
        {kind === "ratio"
          ? tx(
              locale,
              `Schematische transmissie · rendement ${label("efficiency")}% · niet op schaal`,
              `Schematic transmission · efficiency ${label("efficiency")}% · not to scale`,
            )
          : tx(locale, "Stationair asvermogen P = T · ω", "Steady-state shaft power P = T · ω")}
      </figcaption>
    </figure>
  );
}
