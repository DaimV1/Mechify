// Pass a unique useId() prefix per SVG so multiple drawings can share a page.
export function BlueprintPaints({ id }: { id: string }) {
  return (
    <defs>
      <pattern
        id={id + "-hatch"}
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(36)"
      >
        <rect width="7" height="7" stroke="none" fill="var(--bp-metal, #19262c)" />
        <path d="M0 0V7" stroke="var(--bp-hatch, #71878e)" strokeWidth="1.6" />
      </pattern>
      <pattern
        id={id + "-sleeve"}
        width="5"
        height="5"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-36)"
      >
        <rect width="5" height="5" stroke="none" fill="var(--bp-section, #154540)" />
        <path d="M0 0V5" stroke="var(--bp-teal, #48e5d0)" strokeWidth="2" />
      </pattern>
      <linearGradient id={id + "-steel"} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="var(--bp-steel, #263941)" />
        <stop offset=".25" stopColor="var(--bp-steel, #43565d)" />
        <stop offset=".38" stopColor="var(--bp-steel, #32464e)" />
        <stop offset=".8" stopColor="var(--bp-steel, #1c2a30)" />
        <stop offset="1" stopColor="var(--bp-steel, #2b4149)" />
      </linearGradient>
      <marker
        id={id + "-arrow"}
        markerWidth="9"
        markerHeight="6"
        refX="8"
        refY="3"
        orient="auto-start-reverse"
        markerUnits="userSpaceOnUse"
      >
        <path fill="var(--bp-teal, #48e5d0)" stroke="none" d="M0 0L9 3 0 6Z" />
      </marker>
    </defs>
  );
}
