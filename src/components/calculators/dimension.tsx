import type { ReactNode } from "react";
import { useLocale } from "@/lib/i18n/locale-context";
import { focusField } from "./focus-field";
import "./dimension.css";

export function Dimension({
  field,
  label,
  children,
  hit,
}: {
  field?: string;
  label: string;
  children: ReactNode;
  hit?: readonly [number, number, number, number];
}) {
  const { locale } = useLocale();
  if (!field) return <>{children}</>;
  return (
    <g
      role="button"
      className="dimension-link"
      tabIndex={0}
      aria-controls={field}
      aria-label={(locale === "nl" ? "Bewerk " : "Edit ") + label}
      onClick={() => focusField(field)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) focusField(field);
        }
      }}
    >
      {hit && (
        <rect
          className="dimension-hit"
          x={hit[0]}
          y={hit[1]}
          width={hit[2]}
          height={hit[3]}
          rx="5"
          fill="transparent"
          stroke="none"
        />
      )}
      {children}
    </g>
  );
}

export function DrawingHint() {
  const { locale } = useLocale();
  return (
    <p className="dimension-hint">
      {locale === "nl"
        ? "Selecteer een onderstreepte maat om de invoer te wijzigen."
        : "Select an underlined dimension to edit its input."}
    </p>
  );
}
