import { useSearchParams, useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { parseQty } from "@/lib/toolkit/units";

type Props = {
  title: string;
  labels: string[];
  evaluate: (values: number[]) => string[];
};

/** Independent query on the selected table, without changing the forward calculation. */
export function ReverseCheck({ title, labels, evaluate }: Props) {
  const { locale } = useLocale();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const raw = labels.map((_, i) => params.get("rev" + i) ?? "");
  const values = raw.map(parseQty);
  const valid = values.every(
    (v): v is number => v !== null && Math.abs(v) <= 1e12 && (v === 0 || Math.abs(v) >= 1e-12),
  );
  const results = valid ? evaluate(values) : [];
  return (
    <details
      className="my-4 rounded-md border border-line-strong p-4"
      open={params.has("rev0") || params.has("rev1") || undefined}
    >
      <summary className="cursor-pointer font-semibold text-accent">{title}</summary>
      <div className="my-3 grid gap-3 sm:grid-cols-2">
        {labels.map((label, i) => (
          <label key={i} className="text-sm">
            {label}
            <input
              className="mt-1 block w-full rounded-md border border-line-strong bg-paper p-2 font-mono text-ink"
              inputMode="decimal"
              value={raw[i]}
              onChange={(event) => {
                const next = new URLSearchParams(params);
                next.set("rev" + i, event.target.value);
                navigate({ search: next.toString(), hash }, { replace: true });
              }}
            />
          </label>
        ))}
      </div>
      <div aria-live="polite" className="text-sm tabular-nums">
        {!valid
          ? locale === "nl"
            ? "Vul de velden in met geldige getallen."
            : "Enter valid numbers in all fields."
          : results.length
            ? results.map((s, i) => <p key={i}>{s}</p>)
            : locale === "nl"
              ? "Geen overeenkomst. Controleer de invoer en het tabelbereik."
              : "No match. Check input and table limits."}
      </div>
    </details>
  );
}
