import { ArrowLeftRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@/lib/reference-router";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { tx, useLocale } from "@/lib/i18n/locale";
import {
  CATEGORIES,
  categoryById,
  convert,
  factorLine,
  formatQty,
  parseQty,
  belowAbsoluteZero,
  type CategoryId,
} from "@/lib/toolkit/units";
import { CalcEyebrow, CalcPanel, CopyLink, CopyResult, Field, Note, SelectInput } from "./calc-ui";

const CAT_EN: Record<CategoryId, string> = {
  lengte: "Length",
  oppervlakte: "Area",
  volume: "Volume",
  massa: "Mass",
  kracht: "Force",
  druk: "Pressure",
  temperatuur: "Temperature",
  snelheid: "Speed",
  koppel: "Torque",
  vermogen: "Power",
  energie: "Energy",
  hoek: "Angle",
};

const controlClass =
  "h-12 w-full rounded-md border border-line-strong bg-paper px-3 font-mono text-base text-ink tabular-nums outline-none transition-[border-color,box-shadow] duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30";

export function EenhedenCalc() {
  const { locale } = useLocale();
  // Keep invalid selections visible until corrected. Never convert under a guessed unit.
  const [params] = useSearchParams();
  const read = (key: string) => (params.getAll(key).length > 1 ? "" : params.get(key));
  const initialValue = read("val");
  const navigate = useNavigate({ from: "/toolkit/eenheden" });
  const initialSide = read("side") ?? "from";
  const [catId, setCatId] = useState(read("cat") ?? "lengte");
  const category = CATEGORIES.find((item) => item.id === catId);
  const [fromId, setFromId] = useState(read("from") ?? category?.defaultFrom ?? "");
  const [toId, setToId] = useState(read("to") ?? category?.defaultTo ?? "");
  const [rawFrom, setRawFrom] = useState(initialSide === "from" ? (initialValue ?? "80") : "");
  const [edited, setEdited] = useState(initialSide);
  const [rawToEdit, setRawToEdit] = useState(initialSide === "to" ? (initialValue ?? "") : "");

  useEffect(() => {
    const val = edited === "from" ? rawFrom : rawToEdit;
    navigate({
      search: (prev) => ({
        ...prev,
        cat: catId,
        from: fromId,
        to: toId,
        val,
        side: edited,
      }),
      replace: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catId, fromId, toId, edited, rawFrom, rawToEdit]);

  const note = category ? tx(locale, category.note, category.noteEn) : "";
  const from = category?.units.find((unit) => unit.id === fromId);
  const to = category?.units.find((unit) => unit.id === toId);
  const validSide = edited === "from" || edited === "to";
  const typed = parseQty(edited === "from" ? rawFrom : rawToEdit);
  const sourceUnit = edited === "from" ? from : to;
  const tooCold = typed != null && sourceUnit && belowAbsoluteZero(typed, sourceUnit);
  const sourceValue = validSide && from && to && !tooCold ? typed : null;
  const fromShown =
    sourceValue == null || !from || !to
      ? null
      : edited === "from"
        ? sourceValue
        : convert(sourceValue, to, from);
  const toShown =
    sourceValue == null || !from || !to
      ? null
      : edited === "to"
        ? sourceValue
        : convert(sourceValue, from, to);

  const rawFromDisplay =
    edited === "from" ? rawFrom : fromShown == null ? "" : formatQty(fromShown, locale);
  const rawToDisplay =
    edited === "to" ? rawToEdit : toShown == null ? "" : formatQty(toShown, locale);

  function pickCategory(next: CategoryId) {
    const cat = categoryById(next);
    setCatId(next);
    setFromId(cat.defaultFrom);
    setToId(cat.defaultTo);
    if (edited === "to") setRawFrom(rawToEdit);
    setEdited("from");
  }

  function pickFrom(id: string) {
    if (id === toId) setToId(fromId);
    setFromId(id);
  }

  function pickTo(id: string) {
    if (id === fromId) setFromId(toId);
    setToId(id);
  }

  function swap() {
    if (!from || !to || !validSide) return;
    setFromId(to.id);
    setToId(from.id);
    if (edited === "from") {
      setRawToEdit(rawFrom);
      setEdited("to");
    } else {
      setRawFrom(rawToEdit);
      setEdited("from");
    }
  }

  const table = useMemo(() => {
    if (!category || !sourceUnit || sourceValue == null) return [];
    return category?.units.map((unit) => ({
      unit,
      value: convert(sourceValue, sourceUnit, unit),
    }));
  }, [category, sourceUnit, sourceValue]);

  const copy = useMemo(() => {
    if (
      !from ||
      !to ||
      fromShown == null ||
      toShown == null ||
      !Number.isFinite(fromShown) ||
      !Number.isFinite(toShown)
    )
      return "";
    const lines = [
      `${formatQty(fromShown, locale)} ${from.symbol} = ${formatQty(toShown, locale)} ${to.symbol}`,
      factorLine(from, to, locale) ?? note,
    ];
    for (const row of table) {
      if (row.unit.id === from.id || row.unit.id === to.id) continue;
      lines.push(`${formatQty(row.value, locale)} ${row.unit.symbol}`);
    }
    return lines.join("\n");
  }, [locale, note, from, fromShown, table, to, toShown]);

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {tx(locale, "Omrekenen", "Convert")}
        </h2>
        <Note>
          {tx(
            locale,
            "SI, metrisch en imperial. Temperatuur vanaf 0 K. Komma en punt mogen allebei. Typ links of rechts; de andere kant volgt.",
            "SI, metric and imperial. Temperatures start at 0 K. Comma and point both work. Type left or right; the other side follows.",
          )}
        </Note>

        <div className="mt-6">
          <Field label={tx(locale, "Grootheid", "Quantity")}>
            <SelectInput
              value={category?.id ?? ""}
              aria-invalid={!category || undefined}
              onChange={(v) => pickCategory(v as CategoryId)}
            >
              {!category && (
                <option value="" disabled>
                  {tx(locale, "Kies een grootheid", "Choose a quantity")}
                </option>
              )}
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {locale === "en" ? CAT_EN[cat.id] : cat.label}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>

        <div className="mt-4 grid gap-6 sm:grid-cols-2 sm:gap-4">
          <div className="flex flex-col gap-4">
            <Field label={tx(locale, "Van", "From")}>
              <SelectInput
                value={from?.id ?? ""}
                disabled={!category}
                aria-invalid={!from || undefined}
                onChange={pickFrom}
              >
                {!from && (
                  <option value="" disabled>
                    {tx(locale, "Kies een eenheid", "Choose a unit")}
                  </option>
                )}
                {category?.units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.symbol} — {tx(locale, unit.name, unit.nameEn)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field
              label={tx(
                locale,
                `Waarde (${from?.symbol ?? "—"})`,
                `Value (${from?.symbol ?? "—"})`,
              )}
            >
              <QtyInput
                value={rawFromDisplay}
                unit={from?.symbol ?? ""}
                invalid={edited === "from" && !copy}
                onChange={(v) => {
                  setEdited("from");
                  setRawFrom(v);
                }}
              />
            </Field>
          </div>
          <div className="flex flex-col gap-4">
            <Field label={tx(locale, "Naar", "To")}>
              <SelectInput
                value={to?.id ?? ""}
                disabled={!category}
                aria-invalid={!to || undefined}
                onChange={pickTo}
              >
                {!to && (
                  <option value="" disabled>
                    {tx(locale, "Kies een eenheid", "Choose a unit")}
                  </option>
                )}
                {category?.units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.symbol} — {tx(locale, unit.name, unit.nameEn)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field
              label={tx(locale, `Waarde (${to?.symbol ?? "—"})`, `Value (${to?.symbol ?? "—"})`)}
            >
              <QtyInput
                value={rawToDisplay}
                unit={to?.symbol ?? ""}
                invalid={edited === "to" && !copy}
                onChange={(v) => {
                  setEdited("to");
                  setRawToEdit(v);
                }}
              />
            </Field>
          </div>
        </div>

        <div className="mt-4 print:hidden">
          <Button
            type="button"
            variant="secondary"
            disabled={!from || !to || !validSide}
            onClick={swap}
          >
            <ArrowLeftRight className="size-4" />
            {tx(locale, "Wissel van/naar", "Swap from/to")}
          </Button>
        </div>

        {copy && from && to ? (
          <>
            {factorLine(from, to, locale) ? (
              <p className="mt-4 font-mono text-sm text-muted">{factorLine(from, to, locale)}</p>
            ) : (
              <p className="mt-4 text-sm text-muted">{note}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
          </>
        ) : (
          <p className="mt-5 text-sm text-muted" role="alert" id="conversion-error">
            {!category || !from || !to
              ? tx(
                  locale,
                  "Kies een geldige grootheid en twee bijbehorende eenheden.",
                  "Choose a valid quantity and two matching units.",
                )
              : tooCold
                ? tx(
                    locale,
                    "De temperatuur mag niet lager zijn dan 0 K (−273,15 °C of −459,67 °F).",
                    "Temperature cannot be below 0 K (−273.15 °C or −459.67 °F).",
                  )
                : tx(
                    locale,
                    "Voer een geldig getal in, bijvoorbeeld 1e-3.",
                    "Enter a valid number, e.g. 1e-3.",
                  )}
          </p>
        )}
      </CalcPanel>

      {category && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {tx(
              locale,
              `Alle eenheden in ${category.label.toLowerCase()}`,
              `All units in ${CAT_EN[category.id].toLowerCase()}`,
            )}
          </h2>
          <p className="mt-2 text-sm text-muted">{note}</p>
          <div className="table-scroll mt-4" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{tx(locale, "Eenheid", "Unit")}</th>
                  <th>{tx(locale, "Systeem", "System")}</th>
                  <th>{tx(locale, "Waarde", "Value")}</th>
                </tr>
              </thead>
              <tbody>
                {category.units.map((unit, index) => {
                  const shown = table[index]?.value;
                  const active = unit.id === to?.id || unit.id === from?.id;
                  return (
                    <tr key={unit.id} className={active ? "is-active" : ""}>
                      <th scope="row">
                        {unit.symbol}
                        <span className="ml-2 font-sans font-normal text-muted">
                          {tx(locale, unit.name, unit.nameEn)}
                        </span>
                      </th>
                      <td>{systemLabel(unit.system, locale)}</td>
                      <td>{shown == null ? "—" : formatQty(shown, locale)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-subtle">
            {tx(locale, "Factoren:", "Factors:")}{" "}
            <a
              href="https://www.nist.gov/publications/international-system-units-si-2019-edition"
              className="text-accent hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {tx(locale, "BIPM SI-brochure (NIST SP 330)", "BIPM SI brochure (NIST SP 330)")}
            </a>
            ,{" "}
            <a
              href="https://physics.nist.gov/cuu/pdf/sp811.pdf"
              className="text-accent hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              NIST SP 811
            </a>
            .{" "}
            {tx(
              locale,
              "Inch = 25,4 mm exact. Geen vervanging van een meetrapport of ijkcertificaat.",
              "Inch = 25.4 mm exact. No substitute for a measurement report or calibration certificate.",
            )}
          </p>
        </section>
      )}
    </>
  );
}

function QtyInput({
  value,
  unit,
  invalid,
  onChange,
}: {
  value: string;
  unit: string;
  invalid: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <input
        type="text"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "conversion-error" : undefined}
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => onChange(e.target.value)}
        className={`${controlClass} pr-16`}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-sm text-muted">
        {unit}
      </span>
    </div>
  );
}

function systemLabel(system: "si" | "imp" | "other", locale: "nl" | "en") {
  if (system === "si") return tx(locale, "SI / metrisch", "SI / metric");
  if (system === "imp") return "Imperial / US";
  return tx(locale, "Overig", "Other");
}
