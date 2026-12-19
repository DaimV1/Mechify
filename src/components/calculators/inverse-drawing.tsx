import { useLocale } from "@/lib/i18n/locale-context";
import type { ReactNode } from "react";
import { Dimension, DrawingHint } from "./dimension";
import { focusField } from "./focus-field";
import "./inverse-drawing.css";

const ink = "var(--inv-ink)",
  metal = "var(--inv-metal)",
  ground = "var(--inv-ground)";
function arrow(x: number, y: number, n: number, angle = 0) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} stroke={ink} strokeWidth="2">
      <path d={`M0 0h${n}`} />
      <path d={`M${n} 0l-7 -3v6Z`} fill={ink} />
    </g>
  );
}
const label = (x: number, y: number, t: string) => (
  <text x={x} y={y} textAnchor="middle" stroke="none" fill={ink}>
    {t}
  </text>
);
const axis = <path d="M12 76h336" strokeDasharray="9 3 2 3" opacity=".6" />;
function gear(x: number, r: number) {
  return (
    <g transform={`translate(${x} 76)`}>
      <circle r={r} fill={metal} />
      <circle r={r * 0.78} />
      <circle r={r * 0.4} />
      <circle r={r * 0.23} fill={ground} />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M0 ${r * 0.4}V${r * 0.78}`} transform={`rotate(${i * 60})`} />
      ))}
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
) {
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
              {index > 4 ? (
                <path d="M40 43v60m0 -56l-12 12m12 0l-12 12m12 0l-12 12m12 0l-12 12" />
              ) : (
                <path
                  d="M40 83l-11 16h22ZM320 83l-11 16h22ZM25 99h30M305 99h30M305 104h30"
                  fill={metal}
                />
              )}
              <rect
                x="40"
                y="67"
                width="280"
                height="16"
                fill={metal}
                stroke={v.I ? undefined : ink}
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
              <path d="M40 111v22m280 -22v22M40 124H320m-274 -4l-6 4 6 4m268 -8l6 4 -6 4" />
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
              <path d="M29 56h30v-9h117v9h28v40h-28v9H59v-9H29Z" fill={metal} />
              <path d="M59 47v58m117 -58v58" />
              {r > 0 && (
                <path
                  d={`M29 ${76 - (20 * r) / 51}h175M29 ${76 + (20 * r) / 51}h175`}
                  strokeDasharray="5 4"
                />
              )}
              <circle cx="281" cy="76" r="51" fill={metal} />
              {r > 0 && <circle data-bore="" cx="281" cy="76" r={r} fill={ground} />}
              {axis}
              <path d="M281 12V140" strokeDasharray="9 3 2 3" />
              <path
                stroke={ink}
                strokeWidth="2"
                d="M91 46C67 4 62 146 91 107m0 0l-10 3m10 -3l-2 10"
              />
              {label(104, 28, "T")}
            </>,
          )}
          {dim(
            "D",
            [225, 47, 112, 43],
            <>
              <path d="M230 76h102m-95 -4l-7 4 7 4m88 -8l7 4 -7 4" />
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
            <circle r="63" fill={metal} />
            <circle r="52" fill={ground} />
            <circle r="31" fill={metal} />
            <circle r="22" fill={ground} />
            <path d="M-86 0H86M0 -74V74" opacity=".7" strokeDasharray="8 4 2 4" />
            {Array.from({ length: 10 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 36})`} stroke={ink} fill={metal}>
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
              {gear(180 - b, a)}
              {gear(180 + a, b)}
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
              <path d="M68 113H292" strokeDasharray="8 4" />
              <path d="M68 113Q180 2 292 113" stroke={metal} strokeWidth="11" />
              <path d="M68 113Q180 2 292 113" stroke={ink} strokeDasharray="5 3" strokeWidth="2" />
              <circle cx="68" cy="113" r="5" fill={metal} />
              <circle cx="292" cy="113" r="5" fill={metal} />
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
              <path d="M68 99V20m224 79V20M68 27h95m34 0h95m-217 -4l-7 4 7 4m210 -8l7 4 -7 4" />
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
              <path fill={metal} d="M78 27h102v98H78ZM180 27h102v98H180Z" />
              <path d="M48 53h29v46H48l-4 -5V58ZM77 65h235v22H77ZM283 53h24v46h-24Z" fill={metal} />
              {axis}
              <path d="M256 68h56M256 84h56M54 53v46m18 -46v46m219 -46v46m11 -46v46" />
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
              <path d="M103 76H225" strokeWidth="12" />
              <rect x="30" y="40" width="94" height="72" rx="10" fill={metal} />
              <path d="M47 40v72m64 -72v72M53 51h52M53 58h52M53 65h52M53 72h52M53 79h52M53 86h52M53 93h52M53 100h52M43 112v8h68v-8" />
              <circle cx="225" cy="76" r="42" fill={metal} />
              <circle cx="225" cy="76" r="32" />
              <circle cx="225" cy="76" r="9" />
              <path d="M225 34H342M225 118H342" />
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
  const v = Object.fromEntries(inputs.map((x) => [x.key, Number(x.value.replace(",", "."))]));
  const display = (x: (typeof inputs)[number]) =>
    [symbols[x.key] ?? x.key, x.value.replace(/[.,]/, locale === "nl" ? "," : "."), x.unit]
      .filter(Boolean)
      .join(" ");
  const dim: DimensionTarget = (key, hit, content) => {
    const x = inputs.find((input) => input.key === key);
    return x ? (
      <Dimension field={x.id} label={x.name + " " + display(x)} hit={hit}>
        {content}
      </Dimension>
    ) : (
      content
    );
  };
  return (
    <figure className="inverse-figure">
      <svg
        viewBox="0 0 360 152"
        role="group"
        aria-label={title}
        stroke="currentColor"
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        {sketch(tool, v, index, dim, title)}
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
