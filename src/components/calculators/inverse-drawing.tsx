import { useLocale } from "@/lib/i18n/locale-context";
import { useId, type ReactNode } from "react";
import { BlueprintPaints } from "@/components/blueprint-paints";
import { Dimension, DrawingHint } from "./dimension";
import { focusField } from "./focus-field";
import "./inverse-drawing.css";

const ink = "var(--inv-ink)",
  fine = "var(--bp-hatch, #a5b9c0)",
  ground = "var(--inv-ground)";
const profile = { className: "bp-profile", pathLength: "1" };
function arrow(x: number, y: number, n: number, angle = 0) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} stroke={ink} strokeWidth="1.45">
      <path d={`M0 0h${n}`} />
      <path d={`M${n} 0l-8 -3v6Z`} stroke="none" fill={ink} />
    </g>
  );
}
const label = (x: number, y: number, t: string) => (
  <text x={x} y={y} textAnchor="middle" stroke="none" fill={ink}>
    {t}
  </text>
);
const axis = <path className="bp-axis" d="M12 76h336" />;
function gear(x: number, r: number, metal: string) {
  return (
    <g transform={`translate(${x} 76)`}>
      <circle {...profile} r={r} fill={metal} />
      <g className="bp-detail" strokeWidth="1">
        <circle r={r * 0.9} stroke={ink} strokeDasharray="6 3 1 3" />
        <circle r={r * 0.78} fill={ground} />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={`M${-r * 0.09} ${r * 0.77}V${r * 0.35}h${r * 0.18}V${r * 0.77}`}
            transform={`rotate(${i * 60})`}
            fill={metal}
          />
        ))}
        <circle r={r * 0.4} fill={metal} />
        <circle r={r * 0.23} fill={ground} />
      </g>
      <path className="bp-axis" d={`M0 ${-r - 7}V${r + 7}`} />
    </g>
  );
}
type DimensionTarget = (
  key: string,
  hit: [number, number, number, number],
  content: ReactNode,
) => ReactNode;
function sketch(
  tool: string,
  v: Record<string, number>,
  index: number,
  dim: DimensionTarget,
  title: string,
  id: string,
) {
  const tip = `url(#${id}-arrow)`;
  const metal = `url(#${id}-steel)`;
  const hatch = `url(#${id}-hatch)`;
  const drawing = (children: ReactNode) => (
    <g role="img" aria-label={title}>
      {children}
    </g>
  );
  switch (tool) {
    case "beam": {
      const x = 40 + 280 * (v.offset / v.L);
      return (
        <>
          {drawing(
            <>
              <g className="bp-detail">
                {index > 4 ? (
                  <>
                    <path d="M40 43H25v60h15" stroke="none" fill={hatch} />
                    <path d="M40 43v60" strokeWidth="2" />
                  </>
                ) : (
                  <>
                    <path d="M40 83l-11 16h22ZM320 83l-11 16h22Z" fill={metal} />
                    <path d="M25 99h30v8H25ZM305 105h30v6h-30Z" stroke="none" fill={hatch} />
                    <path d="M25 99h30M305 99h30M305 105h30" />
                    {[312, 320, 328].map((cx) => (
                      <circle key={cx} cx={cx} cy="102" r="2.6" fill={metal} strokeWidth="1" />
                    ))}
                  </>
                )}
              </g>
              <path
                {...profile}
                d="M40 67H320V83H40Z"
                fill={metal}
                stroke={v.I ? undefined : ink}
              />
              <path
                className="bp-detail"
                d="M40 70H320M40 80H320"
                stroke={fine}
                strokeWidth=".75"
              />
              {axis}
            </>,
          )}
          {"offset" in v ? (
            <g
              data-load-x={x}
              className="inverse-motion"
              style={{ transform: "translateX(" + x + "px)" }}
            >
              {dim(
                "load",
                [-22, 2, 44, 58],
                <>
                  {arrow(0, 31, 33, 90)}
                  {label(0, 22, "F")}
                </>,
              )}
            </g>
          ) : (
            <>
              {dim(
                "line",
                [34, 1, 292, 64],
                <>
                  <path d="M40 31H320" stroke={ink} />
                  {Array.from({ length: 11 }, (_, i) => (
                    <g key={i}>{arrow(40 + 28 * i, 31, 33, 90)}</g>
                  ))}
                  {label(180, 22, "q")}
                </>,
              )}
            </>
          )}
          {dim(
            "L",
            [34, 112, 292, 39],
            <>
              <path d="M40 111v22m280 -22v22" />
              <path d="M40 124H320" markerStart={tip} markerEnd={tip} />
              {label(180, 144, "L")}
            </>,
          )}
          {dim("I", [158, 69, 44, 42], <>{label(180, 104, "I")}</>)}
        </>
      );
    }
    case "shaft": {
      const r = 51 * ((v.bore ?? 0) / v.D);
      return (
        <>
          {drawing(
            <>
              <path
                {...profile}
                d="M29 58l2-2h26q2 0 2-2v-5l2-2h113l2 2v5q0 2 2 2h24l2 2v36l-2 2h-24q-2 0-2 2v5l-2 2H61l-2-2v-5q0-2-2-2H31l-2-2Z"
                fill={metal}
              />
              <g className="bp-detail" stroke={fine} strokeWidth=".9">
                <path d="M31 56v40M59 49v54M61 47v58M174 47v58M176 49v54M202 56v40" />
                {r > 0 && (
                  <path
                    d={`M29 ${76 - (20 * r) / 51}h175M29 ${76 + (20 * r) / 51}h175`}
                    strokeDasharray="5 4"
                  />
                )}
              </g>
              <circle {...profile} cx="281" cy="76" r="51" fill={hatch} />
              {r > 0 && <circle data-bore="" cx="281" cy="76" r={r} fill={ground} />}
              {axis}
              <path className="bp-axis" d="M281 12V140" />
              <g className="bp-dims">
                <path
                  stroke={ink}
                  strokeWidth="2"
                  d="M91 46C67 4 62 146 91 107m0 0l-10 3m10 -3l-2 10"
                />
                {label(104, 28, "T")}
              </g>
            </>,
          )}
          {dim(
            "D",
            [225, 47, 112, 43],
            <>
              <path d="M230 76h102" markerStart={tip} markerEnd={tip} />
              {label(281, 68, "D")}
            </>,
          )}
        </>
      );
    }
    case "life":
      return (
        <>
          <g role="img" aria-label={title} transform="translate(175 76)">
            <circle {...profile} r="63" fill={metal} />
            <circle r="52" fill={ground} />
            <circle {...profile} r="31" fill={metal} />
            <circle r="22" fill={ground} />
            <g className="bp-detail" strokeWidth=".85" stroke={fine}>
              <circle r="60.5" />
              <circle r="54.5" />
              <circle r="28.5" />
              <circle r="24.5" />
              <circle r="41.5" strokeDasharray="6 3 1 3" />
            </g>
            <path className="bp-axis" d="M-86 0H86M0 -74V74" />
            {Array.from({ length: 10 }, (_, i) => (
              <g
                key={i}
                className="bp-detail"
                transform={`rotate(${i * 36})`}
                stroke={ink}
                fill={metal}
              >
                {index > 2 ? (
                  <rect x="-8" y="-52" width="16" height="21" rx="2" />
                ) : (
                  <circle cy="-41.5" r="10.5" />
                )}
              </g>
            ))}
          </g>
          {dim(
            "P",
            [14, 42, 92, 44],
            <>
              {arrow(19, 76, 83)}
              {label(55, 63, "P")}
            </>,
          )}
          {dim(
            "rpm",
            [241, 38, 61, 75],
            <>
              <path stroke={ink} d="M245 42a78 78 0 0 1 0 68l10 -6m-10 6l-2 -11" />
              {label(275, 81, "n")}
            </>,
          )}
        </>
      );
    case "ratio": {
      const ratio = Math.max(0.4, Math.min(2.5, v.i ?? v.n1 / v.n2));
      const a = 60 / Math.max(1, ratio),
        b = a * ratio;
      return (
        <>
          {drawing(
            <>
              {gear(180 - b, a, metal)}
              {gear(180 + a, b, metal)}
              {axis}
            </>,
          )}
          {dim(
            "n1",
            [8, 44, 51, 60],
            <>
              {label(36, 65, v.i ? "T₁" : "n₁")}
              {arrow(14, 94, 38)}
            </>,
          )}
          {dim(
            v.i ? "torque" : "n2",
            [300, 44, 55, 60],
            <>
              {label(324, 65, v.i ? "T₂" : "n₂")}
              {arrow(308, 94, 38)}
            </>,
          )}
        </>
      );
    }
    case "buckling":
      return (
        <>
          {drawing(
            <>
              <path className="bp-axis" d="M68 113H292" />
              <path {...profile} d="M64 109Q180 -5 296 109L288 117Q180 9 72 117Z" fill={metal} />
              <g className="bp-detail">
                <path
                  d="M68 113Q180 2 292 113"
                  stroke={ink}
                  strokeDasharray="5 3"
                  strokeWidth="1.1"
                />
                {[68, 292].map((cx) => (
                  <g key={cx}>
                    <circle cx={cx} cy="113" r="6.5" fill={metal} />
                    <circle cx={cx} cy="113" r="3" fill={ground} strokeWidth="1" />
                  </g>
                ))}
              </g>
            </>,
          )}
          {dim(
            "critical",
            [8, 73, 55, 51],
            <>
              {arrow(15, 113, 44)}
              {label(39, 96, "Fcr")}
            </>,
          )}
          {dim(
            "critical",
            [297, 73, 55, 51],
            <>
              {arrow(345, 113, 44, 180)}
              {label(321, 96, "Fcr")}
            </>,
          )}
          {dim(
            "effective",
            [65, 4, 230, 41],
            <>
              <path d="M68 99V20m224 79V20" />
              <path d="M68 27h95m34 0h95" markerStart={tip} markerEnd={tip} />
              {label(180, 32, "Lₑ")}
            </>,
          )}
          {dim("weak", [157, 61, 46, 43], <>{label(180, 85, "I")}</>)}
        </>
      );
    case "bolt":
      return (
        <>
          {drawing(
            <>
              <path {...profile} fill={hatch} d="M78 27h102v34H78ZM78 91h102v34H78Z" />
              <path
                {...profile}
                fill={`url(#${id}-sleeve)`}
                d="M180 27h102v34H180ZM180 91h102v34H180Z"
              />
              <path {...profile} d="M77 65h233l2 2v18l-2 2H77Z" fill={metal} />
              <path {...profile} d="M48 53h30v46H48l-4 -5V58Z" fill={metal} />
              <path {...profile} d="M282 53h22l3 4v38l-3 4h-22Z" fill={metal} />
              <g className="bp-detail" strokeWidth=".9">
                <path d="M252 68h30M252 84h30M307 68h5M307 84h5M252 65v22M44 65h34M44 87h34M282 65h25M282 87h25" />
                <path
                  d="M49 53q-7 6 0 12q-8 11 0 22q-7 6 0 12M303 53q7 6 0 12q8 11 0 22q7 6 0 12"
                  stroke={fine}
                />
              </g>
              {axis}
            </>,
          )}
          {dim(
            "ext",
            [16, 7, 60, 44],
            <>
              {label(43, 30, "Fₐ")}
              {arrow(77, 42, 50, 180)}
            </>,
          )}
          {dim(
            "ext",
            [283, 7, 60, 44],
            <>
              {arrow(283, 42, 50)}
              {label(320, 30, "Fₐ")}
            </>,
          )}
          {dim(
            "residual",
            [114, 105, 132, 46],
            <>
              <path d="M119 112h48M193 112h48" stroke={ground} strokeWidth="9" />
              {arrow(121, 112, 43)}
              {arrow(239, 112, 43, 180)}
              {label(180, 143, "Fₖ")}
            </>,
          )}
        </>
      );
    case "motor":
      return (
        <>
          {drawing(
            <>
              <path {...profile} d="M103 70H225V82H103Z" fill={metal} />
              <path
                {...profile}
                d="M40 40h74q10 0 10 10v52q0 10-10 10H40q-10 0-10-10V50q0-10 10-10Z"
                fill={metal}
              />
              <g className="bp-detail">
                <path d="M47 40v72m64 -72v72M43 112v8h68v-8M124 62h8v28h-8Z" fill={metal} />
                {[49, 56, 63, 70, 77, 84, 91, 98].map((y) => (
                  <rect
                    key={y}
                    x="53"
                    y={y}
                    width="52"
                    height="3"
                    rx="1"
                    fill={ground}
                    stroke={fine}
                    strokeWidth=".8"
                  />
                ))}
                <path d="M143 65h22v22h-22ZM154 65v22" fill={metal} />
              </g>
              <circle {...profile} cx="225" cy="76" r="42" fill={metal} />
              <g className="bp-detail">
                <circle cx="225" cy="76" r="38" stroke={fine} strokeWidth="1" />
                <circle cx="225" cy="76" r="32" fill={ground} />
                <circle cx="225" cy="76" r="13" fill={metal} />
                <circle cx="225" cy="76" r="9" />
                <path d="M225 34H342M225 118H342" stroke={ink} strokeWidth="2" />
              </g>
              <path className="bp-axis" d="M13 76H270M225 21V131" />
            </>,
          )}
          {dim(
            "traction",
            [230, 4, 114, 41],
            <>
              {arrow(264, 23, 71)}
              {label(250, 28, "F")}
            </>,
          )}
          {dim(
            "speed",
            [270, 59, 73, 42],
            <>
              {arrow(274, 88, 61)}
              {label(298, 79, "v")}
            </>,
          )}
          {dim("power", [54, 5, 48, 42], <>{label(78, 29, "P")}</>)}
        </>
      );
  }
}
const symbols: Record<string, string> = {
  n1: "n₁",
  n2: "n₂",
  torque: "T₂",
  i: "i",
  eta: "η",
  power: "P",
  speed: "v",
  factor: "fᵦ",
  traction: "F",
  D: "D",
  bore: "d",
  tau: "τ",
  effective: "Lₑ",
  weak: "I",
  critical: "Fcr",
  delta: "δ",
  line: "q",
  offset: "a",
  load: "F",
  hours: "L₁₀ₕ",
  rpm: "n",
  residual: "Fₖ",
  loss: "Fz",
  phi: "Φ",
  ext: "Fₐ",
  preload: "Fᵥ",
  limit: "Flim",
};
export function InverseDrawing({
  tool,
  index,
  inputs,
  title,
}: {
  tool: string;
  index: number;
  inputs: { id: string; key: string; value: string; unit: string; name: string }[];
  title: string;
}) {
  const { locale } = useLocale();
  const id = useId();
  const v = Object.fromEntries(inputs.map((x) => [x.key, Number(x.value.replace(",", "."))]));
  const display = (x: (typeof inputs)[number]) =>
    [symbols[x.key] ?? x.key, x.value.replace(/[.,]/, locale === "nl" ? "," : "."), x.unit]
      .filter(Boolean)
      .join(" ");
  const dim: DimensionTarget = (key, hit, content) => {
    const x = inputs.find((input) => input.key === key);
    return (
      <g className="bp-dims" stroke={ink} strokeWidth="1.15">
        <Dimension field={x?.id} label={x ? x.name + " " + display(x) : ""} hit={hit}>
          {content}
        </Dimension>
      </g>
    );
  };
  return (
    <figure className="inverse-figure">
      <svg
        className="tool-blueprint"
        viewBox="0 0 360 152"
        role="group"
        aria-label={title}
        stroke="currentColor"
        fill="none"
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        <BlueprintPaints id={id} />
        {sketch(tool, v, index, dim, title, id)}
      </svg>
      <figcaption>
        {inputs.map((x) => (
          <span key={x.key}>
            <button
              type="button"
              className="print:hidden"
              aria-controls={x.id}
              title={x.name}
              onClick={() => focusField(x.id)}
            >
              <span className="sr-only">{x.name} </span>
              {display(x)}
            </button>
            <span className="hidden print:inline">{display(x)}</span>
          </span>
        ))}
        <DrawingHint />
        <small>
          {locale === "nl" ? "Schematisch · niet op schaal" : "Schematic · not to scale"}
        </small>
      </figcaption>
    </figure>
  );
}
