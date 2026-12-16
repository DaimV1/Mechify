import { tx, useLocale } from "@/lib/i18n/locale";

export function CadFilter({ value, onChange, hint, count }: {
  value: string;
  onChange: (value: string) => void;
  hint: string;
  count: number;
}) {
  const { locale } = useLocale();
  return (
    <div className="my-4 flex flex-wrap items-center gap-3">
      <label className="flex flex-wrap items-center gap-3">
        {tx(locale, "Zoeken", "Search")}
        <input type="search" className="min-w-0 max-w-full rounded-lg border border-line bg-panel p-3"
          value={value} onChange={(event) => onChange(event.target.value)} placeholder={hint} />
      </label>
      <span role="status">{tx(locale, "Gevonden", "Matches")} · {count}</span>
    </div>
  );
}

