import { BlueprintPaints } from "../blueprint-paints";
import { numberFor } from "@/lib/i18n/number";
import type { ReactNode } from "react";
import { useId } from "react";
import { tx, useLocale } from "@/lib/i18n/locale";
import { fmtMm } from "@/lib/utils";
import { fmtOring } from "@/lib/calculators/oring";
import { fmtCirclip } from "@/lib/calculators/circlip";
import type { FastenerRow } from "@/lib/toolkit/fastener";
import type { SeegerKind } from "@/lib/toolkit/seeger";
import type { OringKind } from "@/lib/toolkit/oring";
import { dashMm, type Kind as BendKind } from "@/lib/toolkit/kanten";
import { END_CONDITIONS, type EndConditionId } from "@/lib/calculators/knik";
import {
  computeDeflection,
  deflectionShapePoints,
  fmtDotComma,
  type BeamEndCondition,
} from "@/lib/toolkit/deflection";

const FONT = "var(--font-mono)";
const accentColor = "var(--bp-teal, var(--color-accent))";

export function SchemaPanel({ caption, children }: { caption: ReactNode; children: ReactNode }) {
  return (
    <figure className="mt-4 overflow-hidden rounded-lg border border-line bg-elevated">
      <figcaption className="border-b border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-muted">
        {caption}
      </figcaption>
      <div className="px-2 py-3 sm:px-4">{children}</div>
    </figure>
  );
}

// Scale arrowheads down on short dimensions so the two tips remain distinct.
export function DimensionLine({
  x1,
  y1,
  x2,
  y2,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const w = Math.min(7, length * 0.38);
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${angle})`}>
      <path d={`M0 0H${length}`} stroke="currentColor" strokeWidth="1.15" />
      <path
        d={`M0 0l${w} -2.35v4.7Z M${length} 0l${-w} -2.35v4.7Z`}
        fill="currentColor"
        stroke="none"
      />
    </g>
  );
}

function DimH({
  x1,
  x2,
  y,
  label,
  side = "down",
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
  side?: "up" | "down";
}) {
  const a = Math.min(x1, x2);
  const b = Math.max(x1, x2);
  const mid = (a + b) / 2;
  const tick = side === "down" ? 5 : -5;
  const ty = y + (side === "down" ? 16 : -7);
  return (
    <g
      className="bp-dims"
      stroke="currentColor"
      color="var(--dimension-color, var(--bp-teal, var(--color-accent)))"
      fill="none"
      strokeWidth="1"
      fontWeight="inherit"
    >
      <DimensionLine x1={a} y1={y} x2={b} y2={y} />
      <line x1={a} y1={y - tick} x2={a} y2={y + tick} />
      <line x1={b} y1={y - tick} x2={b} y2={y + tick} />
      <text
        x={mid}
        y={ty}
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="12"
        fontFamily={FONT}
      >
        {label}
      </text>
    </g>
  );
}

function DimV({
  x,
  y1,
  y2,
  label,
  side = "left",
}: {
  x: number;
  y1: number;
  y2: number;
  label: string;
  side?: "left" | "right";
}) {
  const a = Math.min(y1, y2);
  const b = Math.max(y1, y2);
  const mid = (a + b) / 2;

  const txPos = x + (side === "left" ? -8 : 8);
  return (
    <g
      className="bp-dims"
      stroke="currentColor"
      color="var(--dimension-color, var(--bp-teal, var(--color-accent)))"
      fill="none"
      strokeWidth="1"
      fontWeight="inherit"
    >
      <DimensionLine x1={x} y1={a} x2={x} y2={b} />
      <line x1={x - 5} y1={a} x2={x + 5} y2={a} />
      <line x1={x - 5} y1={b} x2={x + 5} y2={b} />
      <text
        x={txPos}
        y={mid + 4}
        textAnchor={side === "left" ? "end" : "start"}
        fill="currentColor"
        stroke="none"
        fontSize="12"
        fontFamily={FONT}
      >
        {label}
      </text>
    </g>
  );
}

/** Dimension line running parallel to a feature (e.g. an angled leg), offset to its outer side. */
function DimAligned({
  x1,
  y1,
  x2,
  y2,
  offset,
  label,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  offset: number;
  label: string;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const ax1 = x1 + px * offset;
  const ay1 = y1 + py * offset;
  const ax2 = x2 + px * offset;
  const ay2 = y2 + py * offset;
  const tick = 5;
  const mx = (ax1 + ax2) / 2 + px * 16;
  const my = (ay1 + ay2) / 2 + py * 16;
  const labelW = label.length * 7 + 8;
  return (
    <g color={accentColor}>
      <Ext x1={x1} y1={y1} x2={ax1} y2={ay1} />
      <Ext x1={x2} y1={y2} x2={ax2} y2={ay2} />
      <g
        className="bp-dims"
        stroke="currentColor"
        color={accentColor}
        fill="none"
        strokeWidth="1"
        fontWeight="600"
      >
        <DimensionLine x1={ax1} y1={ay1} x2={ax2} y2={ay2} />
        <line x1={ax1 - px * tick} y1={ay1 - py * tick} x2={ax1 + px * tick} y2={ay1 + py * tick} />
        <line x1={ax2 - px * tick} y1={ay2 - py * tick} x2={ax2 + px * tick} y2={ay2 + py * tick} />
      </g>
      {/* backing plate so the label stays legible over the leg it runs beside */}
      <rect
        className="bp-dims"
        x={mx - labelW / 2}
        y={my - 13}
        width={labelW}
        height={17}
        fill="var(--color-elevated)"
      />
      <text
        className="bp-dims"
        fontWeight="600"
        x={mx}
        y={my}
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="12"
        fontFamily={FONT}
      >
        {label}
      </text>
    </g>
  );
}

function Ext({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <line
      className="bp-dims"
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={accentColor}
      strokeWidth="0.9"
      opacity="0.75"
    />
  );
}

export function BoltSection({ row, hole }: { row: FastenerRow | null; hole: number | null }) {
  const { locale } = useLocale();
  const uid = useId().replace(/:/g, "");
  const d = row ? `d M${row.d}` : "d";
  const D = hole != null ? `D ${numberFor(locale, fmtMm, hole)}` : "D";
  const k = row ? `k ${numberFor(locale, fmtMm, row.k)}` : "k";
  const sw = row ? `SW ${numberFor(locale, fmtMm, row.sw)}` : "SW";
  const plate = tx(locale, "plaat", "plate");

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-xl text-ink"
      viewBox="0 0 460 300"
      role="img"
      aria-label={tx(
        locale,
        "Doorsnede: zeskantbout door twee platen, met kop k, doorlaat D, draad d en SW",
        "Section: hex bolt through two plates, head k, clearance D, thread d and SW",
      )}
    >
      <BlueprintPaints id={uid} />
      <g stroke="currentColor" strokeWidth="1.4">
        {[48, 196].map((x) => (
          <g key={x}>
            <rect
              className="bp-profile"
              pathLength="1"
              x={x}
              y="96"
              width="92"
              height="38"
              fill={`url(#${uid}-hatch)`}
            />
            <rect
              className="bp-profile"
              pathLength="1"
              x={x}
              y="134"
              width="92"
              height="38"
              fill={`url(#${uid}-sleeve)`}
            />
          </g>
        ))}
        <g fill={`url(#${uid}-steel)`}>
          <path className="bp-profile" pathLength="1" d="M150 96H186V196H150Z" />
          <path className="bp-profile" pathLength="1" d="M122 96V70L128 64H208L214 70V96Z" />
          <path
            className="bp-profile"
            pathLength="1"
            d="M122 172H150V196H127L122 191Z M186 172H214V191L209 196H186Z"
          />
        </g>
        <g className="bp-detail" fill="none" strokeWidth=".9">
          <path d="M122 70Q132 63 142 70Q168 59 194 70Q204 63 214 70M142 70V96M194 70V96M142 172V192M194 172V192M122 191Q132 198 142 192L150 194M186 194L194 192Q204 198 214 191" />
          <path stroke={accentColor} d="M154 144V196M182 144V196M150 144H186" />
        </g>
      </g>
      <path className="bp-axis" d="M168 43V211" stroke={accentColor} strokeDasharray="16 4 3 4" />
      <g
        className="bp-detail"
        fill="currentColor"
        fontSize="12"
        fontFamily={FONT}
        stroke="var(--color-paper)"
        strokeWidth="3"
        paintOrder="stroke"
      >
        <text x="64" y="120">
          {plate}
        </text>
        <text x="64" y="158">
          {plate}
        </text>
      </g>

      <Ext x1={122} y1={64} x2={122} y2={40} />
      <Ext x1={214} y1={64} x2={214} y2={40} />
      <DimH x1={122} x2={214} y={36} label={sw} side="up" />

      <Ext x1={218} y1={64} x2={318} y2={64} />
      <Ext x1={292} y1={96} x2={318} y2={96} />
      <DimV x={324} y1={64} y2={96} label={k} side="right" />

      <Ext x1={150} y1={196} x2={150} y2={212} />
      <Ext x1={186} y1={196} x2={186} y2={212} />
      <DimH x1={150} x2={186} y={220} label={d} />

      <Ext x1={140} y1={196} x2={140} y2={244} />
      <Ext x1={196} y1={196} x2={196} y2={244} />
      <DimH x1={140} x2={196} y={252} label={D} />
    </svg>
  );
}

export function KeywaySection({
  row,
}: {
  row: { b: number; h: number; t1: number; t2: number; depthTol: number } | null;
}) {
  const { locale } = useLocale();
  const uid = useId().replace(/:/g, "");
  const cx = 150;
  const cy = 150;
  const rHub = 112;
  const rShaft = 74;
  const bw = 30;
  const t2 = 20;
  const t1 = 26;
  const keyTop = cy - rShaft - t2;
  const keyBot = cy - rShaft + t1;
  const keyL = cx - bw / 2;
  const keyR = cx + bw / 2;
  const t1l = row
    ? `t₁ ${numberFor(locale, fmtMm, row.t1)} +${numberFor(locale, fmtMm, row.depthTol)}/0`
    : "t₁";
  const t2l = row
    ? `t₂ ${numberFor(locale, fmtMm, row.t2)} +${numberFor(locale, fmtMm, row.depthTol)}/0`
    : "t₂";
  const bl = row ? `b ${row.b}` : "b";

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-xl text-ink"
      viewBox="0 0 460 310"
      role="img"
      aria-label={tx(
        locale,
        "Dwarsdoorsnede spiebanen in as en naaf met t1, t2 en nominale breedte b; spie weggelaten",
        "Cross-section of shaft and hub keyways with t1, t2 and nominal width b; key omitted",
      )}
    >
      <BlueprintPaints id={uid} />
      <circle
        className="bp-profile"
        pathLength="1"
        strokeWidth="1.45"
        cx={cx}
        cy={cy}
        r={rHub}
        fill={`url(#${uid}-hatch)`}
        stroke="currentColor"
      />
      <circle
        className="bp-profile"
        pathLength="1"
        strokeWidth="1.45"
        cx={cx}
        cy={cy}
        r={rShaft}
        fill={`url(#${uid}-sleeve)`}
        stroke="currentColor"
      />
      {/* Empty groove envelope: the mating key is intentionally omitted. */}
      <rect
        x={keyL}
        y={keyTop}
        width={bw}
        height={t1 + t2}
        rx="0"
        fill="var(--color-paper)"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        className="bp-axis"
        stroke={accentColor}
        strokeDasharray="18 4 3 4"
        d="M24 150H276M150 41V269"
      />
      {/* groove walls */}
      <line x1={keyL} y1={keyTop} x2={keyL} y2={keyBot} stroke="currentColor" strokeWidth="1.2" />
      <line x1={keyR} y1={keyTop} x2={keyR} y2={keyBot} stroke="currentColor" strokeWidth="1.2" />
      <g className="bp-detail" stroke="var(--color-paper)" strokeWidth="3.5" paintOrder="stroke">
        <text
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fill="currentColor"
          fontSize="12"
          fontFamily={FONT}
        >
          {tx(locale, "as", "shaft")}
        </text>
        <text x={58} y={cy - 48} fill="currentColor" fontSize="12" fontFamily={FONT}>
          {tx(locale, "naaf", "hub")}
        </text>
      </g>
      <Ext x1={keyR} y1={keyTop} x2={292} y2={keyTop} />
      <Ext x1={keyR} y1={cy - rShaft} x2={292} y2={cy - rShaft} />
      <DimV x={300} y1={keyTop} y2={cy - rShaft} label={t2l} side="right" />

      <Ext x1={keyR} y1={cy - rShaft} x2={292} y2={cy - rShaft} />
      <Ext x1={keyR} y1={keyBot} x2={292} y2={keyBot} />
      <DimV x={300} y1={cy - rShaft} y2={keyBot} label={t1l} side="right" />

      <Ext x1={keyL} y1={keyTop} x2={keyL} y2={36} />
      <Ext x1={keyR} y1={keyTop} x2={keyR} y2={36} />
      <DimH x1={keyL} x2={keyR} y={28} label={bl} side="up" />

      <text x={cx} y={282} textAnchor="middle" fill="currentColor" fontSize="11" fontFamily={FONT}>
        {tx(locale, "b nominaal · kies breedtepassing", "b nominal · select width fit")}
      </text>
    </svg>
  );
}

export function CirclipSection({
  kind,
  d1,
  d2,
  b,
  t,
  diameterLimits,
  widthMinimum = false,
  activeDimension,
}: {
  kind: SeegerKind;
  d1?: number;
  d2?: number;
  b?: number;
  t?: number;
  diameterLimits?: string;
  widthMinimum?: boolean;
  activeDimension?: "d1" | "d2" | "b";
}) {
  const { locale } = useLocale();
  const uid = useId().replace(/:/g, "");
  const asShaft = kind === "as";
  const d1l = d1 != null ? `d₁ Ø${d1}` : "d₁";
  const bl = b != null ? `W ${widthMinimum ? "≥" : ""}${numberFor(locale, fmtCirclip, b)}` : "W";
  const tl = t != null ? `t ${numberFor(locale, fmtCirclip, t)} (ref.)` : "t";
  const range = diameterLimits ?? (d2 != null ? numberFor(locale, fmtCirclip, d2) : "");
  const top = asShaft ? 94 : 58;
  const bottom = 250 - top;
  const accent = (key: typeof activeDimension) =>
    !activeDimension || activeDimension === key ? accentColor : "currentColor";

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-xl text-ink [--dimension-color:currentColor]"
      viewBox="-8 0 476 260"
      role="img"
      aria-label={
        asShaft
          ? tx(
              locale,
              "Lengtedoorsnede as met seegerringgroef DIN 471",
              "Longitudinal section, shaft circlip groove DIN 471",
            )
          : tx(
              locale,
              "Lengtedoorsnede boring met seegerringgroef DIN 472",
              "Longitudinal section, bore circlip groove DIN 472",
            )
      }
    >
      <BlueprintPaints id={uid} />
      {/* Section through the machined part, before fitting the ring. */}
      <path
        className="bp-profile"
        pathLength="1"
        strokeWidth="1.45"
        d={
          asShaft
            ? "M90 76H177V94H207V76H310V174H207V156H177V174H90Z"
            : "M90 44H310V76H207V58H177V76H90Z M90 206H310V174H207V192H177V174H90Z"
        }
        stroke="currentColor"
        fill={`url(#${uid}-hatch)`}
      />
      <path
        className="bp-axis"
        d="M78 125H322"
        stroke={accentColor}
        strokeDasharray="15 4 2 4"
        opacity=".55"
      />
      <g className="bp-dims" color={accent("d1")} fontWeight={activeDimension === "d1" ? 700 : 400}>
        <path d="M65 76H90M65 174H90" stroke="currentColor" />
        <DimV x={65} y1={76} y2={174} label={d1l} side="left" />
        {activeDimension === "d1" && (
          <path d="M90 76H177M90 174H177" stroke="currentColor" strokeWidth="3" />
        )}
      </g>
      <g className="bp-dims" color={accent("d2")} fontWeight={activeDimension === "d2" ? 700 : 400}>
        <path d={`M207 ${top}H340M207 ${bottom}H340`} stroke="currentColor" />
        <DimV x={340} y1={top} y2={bottom} label="d₂" side="right" />
        {activeDimension === "d2" && (
          <path d={`M177 ${top}H207M177 ${bottom}H207`} stroke="currentColor" strokeWidth="3" />
        )}
        <text
          x="230"
          y="238"
          textAnchor="middle"
          fill="currentColor"
          fontSize="15"
          fontFamily={FONT}
        >
          {tx(locale, "Groef", "Groove")} d₂{range && ` Ø${range} mm`}
        </text>
      </g>
      <g className="bp-dims" color={accent("b")} fontWeight={activeDimension === "b" ? 700 : 400}>
        <path d={`M177 29V${top}M207 29V${top}`} stroke="currentColor" />
        <DimH x1={177} x2={207} y={29} label={bl} side="up" />
        {activeDimension === "b" && (
          <path d={`M177 76V${top}M207 76V${top}`} stroke="currentColor" strokeWidth="3" />
        )}
      </g>
      <path d={`M310 76H350M340 ${top}H350`} stroke="currentColor" />
      <DimV x={350} y1={76} y2={top} label={tl} side="right" />
    </svg>
  );
}

export function OringGroove({
  kind,
  t,
  b,
  height,
}: {
  kind: OringKind;
  t?: number;
  b?: number;
  height?: number;
}) {
  const { locale } = useLocale();
  const uid = useId().replace(/:/g, "");
  const axial = kind === "axial";
  const tl = t != null ? `t ${numberFor(locale, fmtOring, t, t < 0.005 ? 8 : 2)}` : "t";
  const bl = b != null ? `b ${numberFor(locale, fmtOring, b)}` : "b";

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-xl text-ink"
      viewBox="0 0 440 230"
      role="img"
      aria-label={tx(
        locale,
        `Vereenvoudigde lege ${axial ? "axiale" : "radiale"} groefdoorsnede: t van oppervlak tot groefbodem, b tussen groefwanden`,
        `Simplified empty ${axial ? "axial" : "radial"} groove section: t from surface to groove floor, b between groove walls`,
      )}
    >
      <BlueprintPaints id={uid} />
      {height != null && t != null && height > t && (
        <g>
          <path d="M40 68H400" stroke="currentColor" strokeDasharray="5 3" />
          <Ext x1={170} y1={150} x2={100} y2={150} />
          <DimV
            x={96}
            y1={68}
            y2={150}
            label={"H " + numberFor(locale, fmtOring, height)}
            side="left"
          />
        </g>
      )}
      <path
        className="bp-profile"
        pathLength="1"
        d="M40 90 H170 V150 H270 V90 H400 V195 H40 Z"
        fill={`url(#${uid}-hatch)`}
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path className="bp-axis" stroke={accentColor} strokeDasharray="15 4 2 4" d="M220 65V162" />
      <path
        className="bp-detail"
        stroke={accentColor}
        strokeWidth="2"
        fill="none"
        d="M170 90V150H270V90"
      />
      <Ext x1={170} y1={90} x2={170} y2={48} />
      <Ext x1={270} y1={90} x2={270} y2={48} />
      <DimH x1={170} x2={270} y={42} label={bl} />
      <Ext x1={270} y1={90} x2={330} y2={90} />
      <Ext x1={270} y1={150} x2={330} y2={150} />
      <DimV x={338} y1={90} y2={150} label={tl} side="right" />
      <text
        className="bp-detail"
        stroke="var(--color-paper)"
        strokeWidth="3"
        paintOrder="stroke"
        x="220"
        y="179"
        textAnchor="middle"
        fill="currentColor"
        fontSize="12"
        fontFamily={FONT}
      >
        {axial
          ? tx(locale, "axiale groef", "axial groove")
          : tx(locale, "radiale groef", "radial groove")}
      </text>
    </svg>
  );
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

export function BendSection({
  kind,
  ri,
  s,
  w,
  t,
}: {
  kind: BendKind;
  ri: number | null;
  s: number | null;
  w: number | null;
  t: number | null;
}) {
  const { locale } = useLocale();
  const uid = useId().replace(/:/g, "");
  const sharp = kind === "scherp";

  // The sheet sits in the die's V-groove at the bottom of the stroke, legs
  // following the die's own 45°/45° walls out into the open air — this is
  // the same for every bend kind; only the Ri/s/w values differ. Only the
  // stroke weight (plate thickness) tracks the real value; leg length and
  // groove width stay fixed so the diagram doesn't reflow with input.
  const bendX = 220;
  const bendY = 224;
  const leg1End = { x: 370, y: 74 };
  const leg2End = { x: 70, y: 74 };
  const path = `M${leg1End.x},${leg1End.y} L${bendX},${bendY} L${leg2End.x},${leg2End.y}`;

  const strokeW = clamp(6 + Math.sqrt(t ?? 2) * 7, 8, 30);
  const accentW = Math.max(strokeW - 3, 5);
  const DIAG = Math.SQRT1_2;

  const wl = w != null ? `w ${numberFor(locale, dashMm, w)}` : "w";
  const sl = s != null ? `s ${numberFor(locale, dashMm, s)}` : "s";
  const ril = ri != null ? `Ri ${numberFor(locale, dashMm, ri)}` : "Ri";
  const tl = t != null ? `t ${numberFor(locale, dashMm, t)}` : "t";

  // Thickness dimension: spans the flat cut edge at the left leg's tip,
  // perpendicular to the leg (width = strokeW). The leg runs along (-1,-1),
  // so its perpendicular is (1,-1) — opposite-sign offsets, not same-sign.
  const halfStroke = strokeW / 2;
  const tTip1 = { x: leg2End.x + DIAG * halfStroke, y: leg2End.y - DIAG * halfStroke };
  const tTip2 = { x: leg2End.x - DIAG * halfStroke, y: leg2End.y + DIAG * halfStroke };

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-xl text-ink"
      viewBox="0 0 440 284"
      role="img"
      aria-label={
        sharp
          ? tx(
              locale,
              "Doorsnede scherpe kant in de matrijs, met groefwijdte w, minimale beenlengte s, plaatdikte t en inwendige radius Ri",
              "Section of a sharp bend in the die, with die width w, minimum leg length s, plate thickness t and inner radius Ri",
            )
          : tx(
              locale,
              "Doorsnede haakse kant (90°) in de matrijs, met groefwijdte w, minimale beenlengte s, plaatdikte t en inwendige radius Ri",
              "Section of a right-angle bend (90°) in the die, with die width w, minimum leg length s, plate thickness t and inner radius Ri",
            )
      }
    >
      <BlueprintPaints id={uid} />
      {/* die */}
      <path
        className="bp-profile"
        pathLength="1"
        d="M40 190H186L220 224L254 190H400V244H40Z"
        fill={`url(#${uid}-hatch)`}
        stroke="currentColor"
        strokeWidth="1.45"
      />
      <path
        className="bp-axis"
        d="M220 30V123M220 178V254"
        strokeDasharray="16 4 2 4"
        stroke={accentColor}
      />
      <text
        className="bp-detail"
        stroke="var(--color-paper)"
        strokeWidth="3"
        paintOrder="stroke"
        x="56"
        y="228"
        fill="currentColor"
        fontSize="12"
        fontFamily={FONT}
      >
        {tx(locale, "matrijs", "die")}
      </text>

      {/* bent sheet — square-cut ends (butt cap), rounded only at the bend itself */}
      <path
        className="bp-profile"
        pathLength="1"
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeW}
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
      <path
        className="bp-detail"
        d={path}
        fill="none"
        stroke={`url(#${uid}-sleeve)`}
        strokeWidth={accentW}
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Ri is the concave (inner) radius, so its label sits inside the V opening, above the apex — not below it in the die's clearance notch */}
      <text
        className="bp-dims"
        color={accentColor}
        fontWeight="600"
        x={bendX}
        y={bendY - 54}
        textAnchor="middle"
        fill="currentColor"
        fontSize="11"
        fontFamily={FONT}
      >
        {ril}
      </text>

      <Ext x1={186} y1={190} x2={186} y2={144} />
      <Ext x1={254} y1={190} x2={254} y2={144} />
      <DimH x1={186} x2={254} y={144} label={wl} side="up" />

      {/* Outside flange dimension: virtual outside corner to the cut edge. */}
      <DimAligned
        x1={bendX}
        y1={bendY + halfStroke * Math.SQRT2}
        x2={leg1End.x + halfStroke * DIAG}
        y2={leg1End.y + halfStroke * DIAG}
        offset={28}
        label={sl}
      />

      {/* plate thickness, directly on the left leg's flat cut edge */}
      <DimAligned x1={tTip1.x} y1={tTip1.y} x2={tTip2.x} y2={tTip2.y} offset={0} label={tl} />
    </svg>
  );
}

function bucklePathH(
  x0: number,
  x1: number,
  cy: number,
  amp: number,
  shape: (t: number) => number,
) {
  const N = 24;
  const pts: string[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = x0 + (x1 - x0) * t;
    const y = cy - amp * shape(t);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function GroundHatchH({ x, y, dir }: { x: number; y: number; dir: 1 | -1 }) {
  const h = 30;
  const n = 4;
  const ticks = [];
  for (let i = 0; i <= n; i++) {
    const ty = y - h / 2 + (i * h) / n;
    ticks.push(
      <line
        key={i}
        x1={x}
        y1={ty}
        x2={x + dir * 9}
        y2={ty - 7}
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.55"
      />,
    );
  }
  return (
    <g>
      <line x1={x} y1={y - h / 2} x2={x} y2={y + h / 2} stroke="currentColor" strokeWidth="1.3" />
      {ticks}
    </g>
  );
}

function BuckleSupportH({
  kind,
  x,
  y,
  dir,
}: {
  kind: "pin" | "fixed" | "free";
  x: number;
  y: number;
  dir: 1 | -1;
}) {
  if (kind === "free") return null;
  if (kind === "fixed") return <GroundHatchH x={x} y={y} dir={dir} />;
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r="4"
        fill="var(--color-paper)"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <GroundHatchH x={x + dir * 11} y={y} dir={dir} />
    </>
  );
}

const BUCKLE_CASES: {
  id: EndConditionId;
  near: "pin" | "fixed";
  far: "pin" | "fixed" | "free";
  shape: (t: number) => number;
}[] = [
  { id: "hh", near: "pin", far: "pin", shape: (t) => Math.sin(Math.PI * t) },
  { id: "fc", near: "fixed", far: "free", shape: (t) => 1 - Math.cos((Math.PI / 2) * t) },
  { id: "ff", near: "fixed", far: "fixed", shape: (t) => (1 - Math.cos(2 * Math.PI * t)) / 2 },
  { id: "fp", near: "fixed", far: "pin", shape: (t) => Math.sin(Math.PI * t) * (1 - 0.3 * t) },
];

/** Only the selected case, drawn as a horizontal beam (load applied at the far/right end). */
export function BucklingModes({ active }: { active: EndConditionId }) {
  const { locale } = useLocale();
  const c = BUCKLE_CASES.find((entry) => entry.id === active) ?? BUCKLE_CASES[0];
  const cond = END_CONDITIONS.find((e) => e.id === c.id);
  const x0 = 90;
  const x1 = 560;
  const cy = 108;
  const amp = 34;
  const d = bucklePathH(x0, x1, cy, amp, c.shape);

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-2xl text-ink"
      viewBox="0 0 640 200"
      role="img"
      aria-label={
        cond
          ? tx(
              locale,
              `Knikvorm ${cond.label}, horizontale staaf, last aan het verre uiteinde`,
              `Buckling mode ${cond.labelEn}, horizontal strut, load at the far end`,
            )
          : ""
      }
    >
      <line
        className="bp-axis"
        x1={x0}
        y1={cy}
        x2={x1}
        y2={cy}
        stroke="currentColor"
        strokeWidth="0.75"
        strokeDasharray="18 4 3 4"
        opacity="0.3"
      />
      <path
        className="bp-profile"
        pathLength="1"
        d={d}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g className="bp-detail">
        <BuckleSupportH kind={c.near} x={x0} y={cy} dir={-1} />
        <BuckleSupportH kind={c.far} x={x1} y={cy} dir={1} />
        <line
          x1={x1 + 30}
          y1={cy}
          x2={x1 + 6}
          y2={cy}
          stroke="currentColor"
          strokeWidth="1.4"
          opacity="0.75"
        />
        <path
          d={`M${x1 + 12},${cy - 4} L${x1 + 6},${cy} L${x1 + 12},${cy + 4}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          opacity="0.75"
        />
      </g>
      <text
        className="bp-dims"
        x={(x0 + x1) / 2}
        y={172}
        textAnchor="middle"
        fill="var(--color-accent)"
        fontSize="13"
        fontFamily={FONT}
        fontWeight={500}
      >
        {cond ? tx(locale, cond.label, cond.labelEn) : ""}
      </text>
      <text
        className="bp-dims"
        x={(x0 + x1) / 2}
        y={190}
        textAnchor="middle"
        fill="currentColor"
        fontSize="11"
        fontFamily={FONT}
        opacity="0.75"
      >
        k = {cond ? cond.k : ""}
      </text>
    </svg>
  );
}

/** Beam with supports for the chosen end condition, a load arrow at x=a, and a marker at the max-deflection point. Not to scale. */
export function BeamDeflection({
  end,
  a,
  L,
  E,
  I,
  P,
}: {
  end: BeamEndCondition;
  a: number;
  L: number;
  E: number;
  I: number;
  P: number;
}) {
  const { locale } = useLocale();
  const x0 = 90;
  const x1 = 560;
  const cy = 100;
  const toX = (v: number) => x0 + (x1 - x0) * (Math.min(Math.max(v, 0), L) / L);
  const loadX = toX(a);

  const result = computeDeflection({ end, L, a, E, I, P });
  const xMax = result?.xMax ?? a;
  const maxX = toX(xMax);
  const showMaxMarker = Math.abs(maxX - loadX) > 4;

  const points = deflectionShapePoints({ end, L, a, E, I, P });
  const peak = points.reduce((m, p) => Math.max(m, Math.abs(p.y)), 0) || 1;
  const amp = 26;
  const curve = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${toX(p.x).toFixed(1)},${(cy + (p.y / peak) * amp).toFixed(1)}`,
    )
    .join(" ");

  const dAtLoad = result ? `δ(a) ${numberFor(locale, fmtDotComma, result.deltaAtLoad, 2)} mm` : "";
  const dMax = result ? `δ_max ${numberFor(locale, fmtDotComma, result.deltaMax, 2)} mm` : "";

  return (
    <svg
      className="tool-blueprint mx-auto w-full max-w-2xl text-ink"
      viewBox="0 0 640 222"
      role="img"
      aria-label={
        end === "cant"
          ? tx(
              locale,
              "Uitkraging, ingeklemd links, puntlast P op afstand a vanaf de inklemming, indicatieve doorbuigingscurve",
              "Cantilever, fixed at the left, point load P at distance a from the fixed end, indicative deflection curve",
            )
          : tx(
              locale,
              "Vrij opgelegde balk, puntlast P op afstand a vanaf het linker steunpunt, indicatieve doorbuigingscurve",
              "Simply supported beam, point load P at distance a from the left support, indicative deflection curve",
            )
      }
    >
      <line
        className="bp-axis"
        x1={x0}
        y1={cy}
        x2={x1}
        y2={cy}
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="18 4 3 4"
        opacity="0.4"
      />
      <path
        className="bp-profile"
        pathLength="1"
        d={curve}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <g className="bp-detail">
        {end === "ss" ? (
          <>
            <BuckleSupportH kind="pin" x={x0} y={cy} dir={-1} />
            <BuckleSupportH kind="pin" x={x1} y={cy} dir={1} />
          </>
        ) : (
          <BuckleSupportH kind="fixed" x={x0} y={cy} dir={-1} />
        )}

        <line
          x1={loadX}
          y1={cy - 40}
          x2={loadX}
          y2={cy - 6}
          stroke="var(--color-accent)"
          strokeWidth="2"
        />
        <path
          d={`M${loadX - 5},${cy - 12} L${loadX},${cy - 4} L${loadX + 5},${cy - 12}`}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x={loadX}
          y={cy - 46}
          textAnchor="middle"
          fill="var(--color-accent)"
          fontSize="13"
          fontFamily={FONT}
          fontWeight={500}
        >
          P
        </text>
      </g>
      <Ext x1={x0} y1={cy} x2={x0} y2={cy + amp + 62} />
      <Ext x1={loadX} y1={cy} x2={loadX} y2={cy + amp + 12} />
      <Ext x1={loadX} y1={cy + amp + (showMaxMarker ? 52 : 34)} x2={loadX} y2={cy + amp + 62} />
      <g className="bp-dims" stroke="var(--color-elevated)" strokeWidth="4" paintOrder="stroke">
        {showMaxMarker ? (
          <>
            <line
              x1={maxX}
              y1={cy + (amp * (points.find((p) => Math.abs(toX(p.x) - maxX) < 3)?.y ?? 0)) / peak}
              x2={maxX}
              y2={cy + amp + 14}
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.6"
            />
            <text
              x={loadX}
              y={cy + amp + 28}
              textAnchor="middle"
              fill="var(--color-accent)"
              fontSize="15"
              fontFamily={FONT}
            >
              {dAtLoad}
            </text>
            <text
              x={maxX}
              y={cy + amp + 47}
              textAnchor="middle"
              fill="currentColor"
              fontSize="15"
              fontFamily={FONT}
            >
              {dMax}
            </text>
          </>
        ) : (
          <text
            x={loadX}
            y={cy + amp + 28}
            textAnchor="middle"
            fill="var(--color-accent)"
            fontSize="15"
            fontFamily={FONT}
          >
            {`δ ${numberFor(locale, fmtDotComma, result?.deltaAtLoad ?? 0, 2)} mm`}
          </text>
        )}
      </g>
      <DimH x1={x0} x2={loadX} y={cy + amp + 62} label="a" side="down" />
    </svg>
  );
}

export function BearingFitChart({
  shaft,
  hole,
  holeAlt,
}: {
  bandIndex: number;
  shaft?: string;
  hole?: string;
  holeAlt?: string | null;
}) {
  const { locale } = useLocale();
  const uid = useId().replace(/:/g, "");

  const cy = 170;
  const shaftTop = cy - 26;
  const shaftBot = cy + 26;
  const innerOuterTop = shaftTop - 22;
  const innerOuterBot = shaftBot + 22;
  const ballR = 16;
  const ballTopCy = innerOuterTop - ballR;
  const ballBotCy = innerOuterBot + ballR;
  const outerInnerTop = ballTopCy - ballR;
  const outerInnerBot = ballBotCy + ballR;
  const outerOuterTop = outerInnerTop - 20;
  const outerOuterBot = outerInnerBot + 20;
  const housingTop = outerOuterTop - 30;

  const ringX = 190;
  const ringW = 100;
  const ballCx = ringX + ringW / 2;
  const housingX = 140;
  const housingW = 200;

  const shaftL = tx(locale, "As", "Shaft");
  const houseL = tx(locale, "Huis", "Housing");
  const shaftLabel = shaft ? `${shaftL} ${shaft}` : shaftL;
  const holeLabel = hole ? `${houseL} ${hole}${holeAlt ? ` / ${holeAlt}` : ""}` : houseL;

  return (
    <svg
      className="tool-blueprint mx-auto w-full text-ink"
      viewBox="-20 0 560 340"
      role="img"
      aria-label={tx(
        locale,
        "Doorsnede van een groefkogellager in een huis, met de pasvlakken bij de as en het huis",
        "Cross-section of a deep-groove ball bearing in a housing, with the fit surfaces at the shaft and housing",
      )}
    >
      <BlueprintPaints id={uid} />

      <defs>
        <radialGradient id={uid + "-ball"} cx=".33" cy=".27" r=".75">
          <stop stopColor="var(--color-ink)" />
          <stop offset=".45" stopColor="var(--color-muted)" />
          <stop offset="1" stopColor="var(--color-line)" />
        </radialGradient>
      </defs>
      <g stroke="currentColor" strokeWidth="1.45">
        {/* Reflect the upper section about the shaft axis. The races are tangent to the ball at the groove floors. */}
        {[1, -1].map((side) => (
          <g key={side} transform={`translate(0 ${cy * (1 - side)}) scale(1 ${side})`}>
            <rect
              className="bp-profile"
              pathLength="1"
              x={housingX}
              y={housingTop}
              width={housingW}
              height={outerOuterTop - housingTop}
              fill={`url(#${uid}-hatch)`}
            />
            <g transform={`translate(${ringX} ${outerOuterTop})`} fill={`url(#${uid}-sleeve)`}>
              <path
                className="bp-profile"
                pathLength="1"
                d="M0 3L3 0H97L100 3V24L98 26H65Q50 14 35 26H2L0 24Z"
              />
              <path
                className="bp-profile"
                pathLength="1"
                d="M0 71L3 74H97L100 71V48L98 46H65Q50 58 35 46H2L0 48Z"
              />
            </g>
            <path
              className="bp-detail"
              d={`M${ringX + 3} ${outerOuterTop}h${ringW - 6} M${ringX + 3} ${shaftTop}h${ringW - 6}`}
              stroke={accentColor}
              strokeWidth="2.4"
            />
          </g>
        ))}
        <rect
          className="bp-profile"
          pathLength="1"
          x={housingX}
          y={shaftTop}
          width={housingW}
          height={shaftBot - shaftTop}
          fill={`url(#${uid}-steel)`}
        />
        {[ballTopCy, ballBotCy].map((y) => (
          <circle
            key={y}
            className="bp-profile"
            pathLength="1"
            cx={ballCx}
            cy={y}
            r={ballR}
            fill={`url(#${uid}-ball)`}
          />
        ))}
      </g>
      <path
        className="bp-axis"
        d="M120 170H360M240 24V316M216 106H264M216 234H264"
        stroke={accentColor}
        strokeDasharray="16 4 2 4"
      />
      <path
        className="bp-dims"
        d="M100 144H138M100 196H138M290 70H380M290 270H380"
        stroke={accentColor}
        opacity=".7"
      />

      {/* shaft fit, in the clear space to the left of the housing */}
      <DimV x={housingX - 40} y1={shaftTop} y2={shaftBot} label={shaftLabel} side="left" />

      {/* housing fit, at the outer-ring / housing-bore interface */}
      <DimV x={380} y1={outerOuterTop} y2={outerOuterBot} label={holeLabel} side="right" />
    </svg>
  );
}
