import { BendClearance } from "./bend-clearance";
import { useEffect, useMemo, useState } from "react";
import { useSearch } from "@/lib/reference-router";
import { useBendingSearchParams } from "@/lib/bending-search-params";
import {
  bendAllowance90,
  bendDeduction90,
  DEFAULT_K_FACTOR,
  KANTEN_SOURCE,
  KINDS,
  MATERIALS,
  THICKNESSES,
  copyLine,
  dashMm as dashMmNl,
  isRiNonMonotone,
  lookupKanten,
  parseBendDimension,
} from "@/lib/toolkit/kanten";
import { tx, useLocale } from "@/lib/i18n/locale";
import {
  CadCallout,
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  Note,
  NumInput,
  ResultGrid,
  SelectInput,
  ValidatedNumField,
} from "./calc-ui";
import { BendSection, SchemaPanel } from "./schema";

function parseK(raw: string): number | null {
  const n = parseBendDimension(raw);
  return n != null && n > 0 && n <= 0.5 ? n : null;
}

export function KantenCalc() {
  const { locale } = useLocale();
  const dashMm = (n: number | null) =>
    locale === "en" ? dashMmNl(n).replace(",", ".") : dashMmNl(n);
  const search = useSearch({ from: "/toolkit/kanten" });
  const [params, setParams] = useBendingSearchParams();
  const [mode, setMode] = useState(
    params.get("mode") ?? (params.has("rev0") ? "thickness" : "lookup"),
  );
  const [available, setAvailable] = useState(params.get("rev0") ?? "");
  const lookup = mode === "lookup";
  const finding = mode === "thickness";
  const length = parseBendDimension(available);
  const lengthError =
    length == null || length <= 0
      ? tx(locale, "Vul een positieve beenlengte in mm in.", "Enter a positive leg length in mm.")
      : undefined;
  const [tRaw, setTRaw] = useState(search.t ?? "2");
  const [material, setMaterial] = useState(search.material ?? "staal");
  const [kind, setKind] = useState(search.kind ?? "haaks");
  const supportedKind = kind === "haaks" || kind === "scherp" ? kind : null;
  const supportedMaterial = MATERIALS.find((m) => m.id === material)?.id ?? null;
  const materialError = tx(
    locale,
    "Kies staal, aluminium, RVS of hoogsterkte.",
    "Choose steel, aluminium, stainless steel or high-strength.",
  );
  const kindError = tx(locale, "Kies haaks of scherp.", "Choose right angle or sharp.");
  const [kRaw, setKRaw] = useState(
    search.k ?? String(DEFAULT_K_FACTOR).replace(".", locale === "nl" ? "," : "."),
  );

  useEffect(() => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries({
          mode: lookup && !available ? undefined : mode,
          rev0: available || undefined,
          t: tRaw,
          material,
          kind,
          k: kRaw || undefined,
        })) {
          if (value === undefined) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tRaw, material, kind, kRaw, mode, available]);
  const t = Number(tRaw);
  const supportedThickness =
    /^\d{1,2}(\.\d{1,2})?$/.test(tRaw) && THICKNESSES.some((value) => value === t);
  const thicknessError = tx(
    locale,
    "Kies een dikte uit de lijst.",
    "Choose a thickness from the list.",
  );
  const row =
    supportedThickness && supportedKind && supportedMaterial
      ? lookupKanten(t, supportedMaterial, supportedKind)
      : null;
  const matches =
    finding && supportedMaterial && supportedKind && length != null && length > 0
      ? THICKNESSES.flatMap((d) => {
          const r = lookupKanten(d, supportedMaterial, supportedKind);
          return r && r.s != null && r.w != null && r.s <= length ? [r] : [];
        })
      : [];
  const kFactor = parseK(kRaw);
  const ri = row?.ri ?? null;
  const bendMath = useMemo(
    () =>
      kind === "haaks" && ri != null && kFactor != null
        ? { ba: bendAllowance90(ri, t, kFactor), bd: bendDeduction90(ri, t, kFactor) }
        : null,
    [kind, ri, t, kFactor],
  );

  const materialLabel = MATERIALS.find((m) => m.id === material)?.label ?? "";
  const materialLabelEn = MATERIALS.find((m) => m.id === material)?.labelEn ?? "";
  const kindLabel = KINDS.find((k) => k.id === kind)?.label ?? "";
  const kindLabelEn = KINDS.find((k) => k.id === kind)?.labelEn ?? "";
  const copy = !row
    ? ""
    : locale === "nl"
      ? copyLine(row, bendMath)
      : `Ri=${dashMm(row.ri)} mm, s=${dashMm(row.s)} mm (min. flange), w=${dashMm(row.w)} mm (die opening), ${dashMm(row.t)} mm ${materialLabelEn} ${kindLabelEn}` +
        (bendMath ? `, BA=${bendMath.ba.toFixed(2)} mm, BD=${bendMath.bd.toFixed(2)} mm` : "");

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {tx(
            locale,
            "Gereedschapsrichtlijnen · 247TailorSteel",
            "Tooling guidelines · 247TailorSteel",
          )}
        </h2>
        <fieldset className="mt-4 flex flex-wrap gap-2">
          <legend className="sr-only">
            {tx(locale, "Wat wil je bepalen?", "What do you need?")}
          </legend>
          {[
            ["lookup", tx(locale, "Beenlengte uit dikte", "Leg length from thickness")],
            ["thickness", tx(locale, "Plaatdikte zoeken", "Find sheet thickness")],
          ].map(([id, label]) => (
            <label
              key={id}
              className="flex items-center gap-2 cursor-pointer rounded-md border border-line-strong px-3 py-2 text-sm has-checked:border-accent has-checked:text-accent focus-within:ring-2 focus-within:ring-accent"
            >
              <input
                type="radio"
                name="tooling-mode"
                value={id}
                checked={mode === id}
                onChange={() => setMode(id)}
                className="accent-accent"
              />
              {label}
            </label>
          ))}
        </fieldset>
        {finding && (
          <Note>
            {tx(
              locale,
              "Meet tot de plaatrand vanaf het theoretische buitenhoekpunt. Alleen combinaties met bekende groefwijdte w en voldoende beenlengte s worden getoond. Controleer gaten, Z-buigingen en maximale zetlengte apart.",
              "Measure from the virtual outside corner to the sheet edge. Only combinations with a known die opening w and sufficient leg length s are shown. Check holes, Z-bends and maximum bend length separately.",
            )}
          </Note>
        )}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {finding ? (
            <ValidatedNumField
              id="kanten-available"
              label={tx(locale, "Beschikbare beenlengte (mm)", "Available leg length (mm)")}
              value={available}
              onChange={setAvailable}
              error={lengthError}
              validateInitially={params.has("rev0")}
            />
          ) : lookup ? (
            <>
              <Field label={tx(locale, "Dikte (mm)", "Thickness (mm)")}>
                <SelectInput
                  id="kanten-thickness"
                  value={supportedThickness ? String(t) : ""}
                  onChange={setTRaw}
                  aria-invalid={!supportedThickness || undefined}
                  aria-describedby={!supportedThickness ? "kanten-thickness-error" : undefined}
                >
                  {!supportedThickness ? (
                    <option value="" disabled>
                      {tx(locale, "Kies een dikte", "Choose a thickness")}
                    </option>
                  ) : null}
                  {THICKNESSES.map((d) => (
                    <option key={d} value={String(d)}>
                      {dashMm(d)}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              {!supportedThickness ? (
                <p id="kanten-thickness-error" className="text-sm text-muted" role="status">
                  {thicknessError}
                </p>
              ) : null}
            </>
          ) : (
            <p role="alert">
              {tx(locale, "Kies een rekenrichting.", "Select a calculation mode.")}
            </p>
          )}
          <Field label={tx(locale, "Materiaal", "Material")}>
            <SelectInput
              id="kanten-material"
              value={supportedMaterial ?? ""}
              onChange={setMaterial}
              aria-invalid={!supportedMaterial || undefined}
              aria-describedby={!supportedMaterial ? "kanten-material-error" : undefined}
            >
              {!supportedMaterial ? (
                <option value="" disabled>
                  {tx(locale, "Kies een materiaal", "Choose a material")}
                </option>
              ) : null}
              {MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {tx(locale, m.label, m.labelEn)}
                </option>
              ))}
            </SelectInput>
          </Field>
          {!supportedMaterial ? (
            <p id="kanten-material-error" className="text-sm text-danger">
              {materialError}
            </p>
          ) : null}
          <Field label={tx(locale, "Kant", "Bend")}>
            <SelectInput
              id="kanten-kind"
              value={supportedKind ?? ""}
              onChange={setKind}
              aria-invalid={!supportedKind || undefined}
              aria-describedby={!supportedKind ? "kanten-kind-error" : undefined}
            >
              {!supportedKind ? (
                <option value="" disabled>
                  {tx(locale, "Kies een kant", "Choose a bend")}
                </option>
              ) : null}
              {KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {tx(locale, k.label, k.labelEn)}
                </option>
              ))}
            </SelectInput>
          </Field>
          {!supportedKind ? (
            <p id="kanten-kind-error" className="text-sm text-danger">
              {kindError}
            </p>
          ) : null}
          {lookup && kind === "haaks" ? (
            <Field label={tx(locale, "K-factor (bend allowance)", "K-factor (bend allowance)")}>
              <NumInput id="kanten-k" value={kRaw} onChange={setKRaw} />
            </Field>
          ) : null}
        </div>
        {finding && supportedMaterial && supportedKind && !lengthError && (
          <div className="mt-4 space-y-3">
            <p role="status" className="text-sm">
              {matches.length
                ? tx(locale, "Passende plaatdiktes", "Matching sheet thicknesses") +
                  " · " +
                  matches.length
                : tx(
                    locale,
                    "Geen combinatie met bekende groefwijdte past binnen deze beenlengte.",
                    "No combination with a known die opening fits this leg length.",
                  )}
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {matches.map((r) => (
                <li key={r.t}>
                  <button
                    type="button"
                    className="w-full rounded-md border border-line-strong p-3 text-left text-sm hover:border-accent focus-visible:ring-2 focus-visible:ring-accent"
                    onClick={() => {
                      setTRaw(String(r.t));
                      setMode("lookup");
                    }}
                  >
                    <span className="block font-semibold text-accent">
                      {tx(locale, "Kies", "Select")} {dashMm(r.t)} mm
                    </span>
                    <span className="tabular-nums">
                      s ≥ {dashMm(r.s)} mm · w = {dashMm(r.w)} mm
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <CopyLink />
          </div>
        )}
        {lookup && row ? (
          <>
            <ResultGrid
              items={
                [
                  {
                    label: tx(locale, "Ri (inwendig)", "Ri (internal)"),
                    value: `${dashMm(row.ri)} mm`,
                  },
                  {
                    label: tx(locale, "s min. beenlengte", "s min. leg length"),
                    value: `${dashMm(row.s)} mm`,
                  },
                  {
                    label: tx(locale, "w groefwijdte", "w die opening"),
                    value: `${dashMm(row.w)} mm`,
                  },
                  {
                    label: tx(locale, "x (Z-buiging)", "x (Z-bend)"),
                    value: `${dashMm(row.x)} mm`,
                  },
                  bendMath
                    ? {
                        label: tx(locale, "Bend allowance (90°)", "Bend allowance (90°)"),
                        value: `${bendMath.ba.toFixed(2).replace(".", locale === "nl" ? "," : ".")} mm`,
                      }
                    : null,
                  bendMath
                    ? {
                        label: tx(locale, "Bend deduction (90°)", "Bend deduction (90°)"),
                        value: `${bendMath.bd.toFixed(2).replace(".", locale === "nl" ? "," : ".")} mm`,
                      }
                    : null,
                ].filter(Boolean) as { label: string; value: string }[]
              }
            />
            <CadCallout
              designation={`t${dashMm(t)} ${tx(locale, materialLabel, materialLabelEn)} · ${tx(locale, kindLabel, kindLabelEn)}`}
              limits={`Ri ${dashMm(row.ri)} · s ${dashMm(row.s)} · w ${dashMm(row.w)} · x ${dashMm(row.x)} mm`}
              copyText={`t${dashMm(t)} mm, ${tx(locale, materialLabel, materialLabelEn)}, ${tx(locale, kindLabel, kindLabelEn)} — Ri ${dashMm(row.ri)} mm, s ${dashMm(row.s)} mm, w ${dashMm(row.w)} mm, x ${dashMm(row.x)} mm (${KANTEN_SOURCE})`}
            />
            {kind === "haaks" && kFactor == null ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {tx(
                  locale,
                  "Vul een K-factor in groter dan 0 en maximaal 0,5.",
                  "Enter a K-factor greater than 0 and at most 0.5.",
                )}
              </p>
            ) : null}
            {bendMath ? (
              <Note>
                {tx(
                  locale,
                  "Alleen voor haaks (90°) — scherp heeft geen vaste hoek. Platte lengte = som beenlengtes tot de buigraaklijn + bend allowance, of som buitenmaten (OML) − bend deduction. K-factor is een richtwaarde (0,3–0,5, afhankelijk van materiaal en Ri/t) — pas aan of meet na op je eigen machine/materiaal.",
                  "Right angle (90°) only — sharp has no fixed angle. Flat length = sum of leg lengths to the bend tangent + bend allowance, or sum of outside dimensions (OML) − bend deduction. K-factor is indicative (0.3–0.5, depending on material and Ri/t) — adjust or verify on your own machine/material.",
                )}
              </Note>
            ) : null}
            {row.thickPlate ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {tx(
                  locale,
                  "10 en 12 mm: niet over de volle plaatlengte. Check de actuele 247-pagina.",
                  "10 and 12 mm: not over the full plate length. Check the current 247 page.",
                )}
              </p>
            ) : null}
            {!row.thickPlate && row.w == null && row.s != null ? (
              <p className="mt-3 text-sm leading-relaxed text-muted" role="status">
                {tx(
                  locale,
                  "w ontbreekt op de 247-pagina bij deze combinatie, terwijl s wel is opgegeven. Geen naburige rij gebruiken — check de actuele 247-pagina.",
                  "w is missing on the 247 page for this combination, while s is given. Do not use a neighboring row — check the current 247 page.",
                )}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
          </>
        ) : lookup && supportedKind && supportedMaterial ? (
          <p className="mt-5 text-sm text-muted" role="status">
            {tx(
              locale,
              "Deze dikte staat niet in de 247-tabellen voor deze combinatie. Geen naburige rij gebruiken.",
              "This thickness is not in the 247 tables for this combination. Do not use a neighboring row.",
            )}
          </p>
        ) : null}
        <Note>
          {tx(
            locale,
            "Shop-spec van 247TailorSteel Sophia, geen ISO of DIN. Discrete diktes; een lege cel is geen buurrij. Bron gecontroleerd: 16-09-2026.",
            "Shop spec from 247TailorSteel Sophia, not ISO or DIN. Discrete thicknesses; an empty cell is not a neighboring row. Source checked: 2026-09-16.",
          )}
        </Note>
        <Note>
          {tx(
            locale,
            "Bevat het product een scherpe buiging? Gebruik dan voor alle zettingen de scherpe tabellen. Een tabelrij bevestigt niet dat elke legering/toestand in die dikte leverbaar of buigbaar is.",
            "If the part contains a sharp bend, use the sharp tables for every bend. A table row does not confirm availability or bendability of every alloy/temper at that thickness.",
          )}
        </Note>
      </CalcPanel>

      {lookup && (
        <details className="mt-8">
          <summary className="cursor-pointer font-display text-xl font-semibold tracking-tight text-ink">
            {tx(
              locale,
              "Extra controle: gat of sleuf nabij de zetting",
              "Additional check: hole or slot near the bend",
            )}
          </summary>
          <BendClearance
            row={row}
            kindValid={supportedKind != null}
            materialValid={supportedMaterial != null}
            thicknessValid={supportedThickness}
          />
        </details>
      )}

      {lookup && supportedKind && supportedMaterial ? (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {tx(locale, "Naslagtabel", "Reference table")} —{" "}
            {tx(locale, materialLabel, materialLabelEn)}, {tx(locale, kindLabel, kindLabelEn)}
          </h2>
          <Note>
            {tx(
              locale,
              "Alle diktes uit de 247-tabellen voor deze materiaal/kant-combinatie, zodat de onderliggende data zonder de rekenhulp te bedienen te controleren is.",
              "Every thickness from the 247 tables for this material/bend combination, so the underlying data can be checked without operating the calculator.",
            )}
          </Note>
          <div className="table-scroll mt-4" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>t (mm)</th>
                  <th>Ri</th>
                  <th>s</th>
                  <th>w</th>
                  <th>x</th>
                </tr>
              </thead>
              <tbody>
                {THICKNESSES.map((rt) => {
                  const r = lookupKanten(rt, supportedMaterial, supportedKind);
                  return (
                    <tr key={rt} className={supportedThickness && rt === t ? "is-active" : ""}>
                      <th scope="row">{dashMm(rt)}</th>
                      <td>
                        {dashMm(r?.ri ?? null)}
                        {r && isRiNonMonotone(supportedKind, supportedMaterial, rt) ? " *" : ""}
                      </td>
                      <td>{dashMm(r?.s ?? null)}</td>
                      <td>{dashMm(r?.w ?? null)}</td>
                      <td>{dashMm(r?.x ?? null)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-subtle">
            {tx(
              locale,
              "* niet-monotoon in de 247-brontabel, geen invoerfout hier.",
              "* not monotonic in the 247 source table, not a transcription error here.",
            )}
          </p>
        </section>
      ) : null}

      {lookup && supportedThickness && supportedKind && supportedMaterial ? (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {tx(locale, "Doorsnede", "Section")}
          </h2>
          <Note>
            {tx(
              locale,
              "Kant in de matrijs: w is de groefwijdte (opening bovenkant matrijs), s de minimale beenlengte, Ri de inwendige radius bij de knik. Maatlijnen volgen de gekozen rij. Geen schaal.",
              "Bend in the die: w is the die opening width, s the minimum leg length, Ri the inner radius at the bend. Dimension lines follow the selected row. Not to scale.",
            )}
          </Note>
          <SchemaPanel
            caption={tx(
              locale,
              kind === "haaks"
                ? "Dwarsdoorsnede · haaks (90°)"
                : "Referentie 90° · waarden uit scherpe tabel",
              kind === "haaks"
                ? "Cross-section · right angle (90°)"
                : "90° reference · values from sharp table",
            )}
          >
            <BendSection
              kind={supportedKind}
              ri={row?.ri ?? null}
              s={row?.s ?? null}
              w={row?.w ?? null}
              t={Number.isFinite(t) ? t : null}
            />
          </SchemaPanel>
        </section>
      ) : null}

      <p className="mt-8 text-sm leading-relaxed text-muted">
        {tx(locale, "Bron:", "Source:")}{" "}
        <a
          href={KANTEN_SOURCE}
          className="text-accent hover:underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          {tx(
            locale,
            "247TailorSteel — richtlijnen voor kanten",
            "247TailorSteel — bending guidelines",
          )}
        </a>
        {tx(
          locale,
          ". Shop-spec Sophia, geen ISO/DIN. Geen commerciële band; altijd hun pagina nalopen (gecontroleerd 16-09-2026). Botsingcontrole, damwandfoto’s en de A–F-tolerantiegrid staan daar, niet hier.",
          ". Shop spec Sophia, not ISO/DIN. No commercial affiliation; always check their page (checked 16-09-2026). Collision checks, tooling photos and the A–F tolerance grid live there, not here.",
        )}
      </p>
    </>
  );
}
