import { useId } from "react";
import { BlueprintPaints } from "@/components/blueprint-paints";
import { tx, type Locale } from "@/lib/i18n/locale";

type Props = {
  label: string;
  min: number;
  max: number;
  value: number | null;
  u: number;
  locale: Locale;
};

export function ToleranceBand({ label, min, max, value, u, locale }: Props) {
  const id = useId();
  if (
    ![min, max, u].every(Number.isFinite) ||
    max <= min ||
    u < 0 ||
    (value !== null && !Number.isFinite(value))
  )
    return null;

  const format = new Intl.NumberFormat(locale === "nl" ? "nl-NL" : "en-GB", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 6,
    useGrouping: false,
  });
  const mm = (v: number) => format.format(v);
  // Fixed limits at 25% and 75% keep even a grossly outlying reading
  // from shrinking the tolerance zone. Arrows mark clipped values.
  // Use the same integer nanometre resolution as compareReading.
  const nm = (v: number) => Math.round(v * 1e6);
  const span = nm(max) - nm(min);
  if (span <= 0) return null;
  const x = (v: number) => 100 + 200 * ((nm(v) - nm(min)) / span);
  const centre = value === null ? null : x(value);
  const a = value === null ? null : x(value - u);
  const b = value === null ? null : x(value + u);
  const left = 14,
    right = 386;
  const offLeft = a !== null && a < left;
  const offRight = b !== null && b > right;
  const measured =
    value === null
      ? tx(locale, "Geen meetwaarde", "No reading")
      : mm(value) + (u > 0 ? " ± " + mm(u) : "") + " mm";
  const limits = mm(min) + " – " + mm(max) + " mm";
  const accent = "var(--bp-teal, #48e5d0)";
  return (
    <figure className="mx-auto my-4 w-full max-w-xl text-ink">
      <figcaption
        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
        data-report-result
      >
        <strong>{label}</strong>
        <span className="font-mono">{measured}</span>
      </figcaption>
      <svg
        className="tool-blueprint block w-full"
        viewBox="0 0 400 112"
        role="img"
        aria-labelledby={id + "-title"}
        stroke="currentColor"
        fill="none"
      >
        <title id={id + "-title"}>
          {[label, tx(locale, "Tolerantiezone", "Tolerance zone"), limits, measured].join(" · ")}
        </title>
        <BlueprintPaints id={id} />
        <path className="bp-axis" d="M6 66H394" />
        <rect
          x="100"
          y="52"
          width="200"
          height="28"
          stroke={accent}
          fill={"url(#" + id + "-sleeve)"}
          strokeWidth="1.5"
        />
        <path stroke={accent} strokeWidth="1.5" d="M100 38V106M300 38V106" />
        <g stroke="var(--color-muted)" strokeWidth="1.25">
          {Array.from({ length: 39 }, (_, i) => (i + 1) * 10).map(
            (p) =>
              p !== 100 && p !== 300 && <path key={p} d={`M${p} 85v${p % 50 === 0 ? 10 : 4}`} />,
          )}
        </g>
        {u > 0 && a !== null && b !== null && a <= right && b >= left && (
          <g strokeWidth="3">
            <line x1={Math.max(left, a)} x2={Math.min(right, b)} y1="26" y2="26" />
            {!offLeft && <path d={`M${a} 17V35`} />}
            {!offRight && <path d={`M${b} 17V35`} />}
          </g>
        )}
        {centre !== null && centre >= left && centre <= right && (
          <g transform={`translate(${centre} 0)`}>
            <path fill="currentColor" d="M-7 6H7L0 16Z" />
            <path stroke="var(--color-paper)" strokeWidth="6" d="M0 49V83" />
            <path strokeWidth="3" d="M0 15V84" />
          </g>
        )}
        {offLeft && <path d="M14 18L4 26L14 34" strokeWidth="3" />}
        {offRight && <path d="M386 18L396 26L386 34" strokeWidth="3" />}
      </svg>
      <div className="grid grid-cols-2 text-center font-mono text-sm" data-report-result>
        <span className="sr-only">{label} </span>
        <span>Min. {mm(min)} mm</span>
        <span>Max. {mm(max)} mm</span>
      </div>
      {(offLeft || offRight) && (
        <p className="mt-1 text-center text-sm text-muted">
          {centre !== null && (centre < left || centre > right)
            ? tx(locale, "Meetwaarde buiten de schaal.", "Reading off scale.")
            : tx(
                locale,
                "Meetinterval deels buiten de schaal.",
                "Measurement interval partly off scale.",
              )}
        </p>
      )}
    </figure>
  );
}
