import { numberFor } from "@/lib/i18n/number";
import { parseDimension } from "@/lib/calculators/measurement";
import { parseQty } from "@/lib/toolkit/units";
import { KeywaySection, SchemaPanel } from "@/components/toolkit/schema";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { KEYWAYS, keyWidthTol, lookupKeyway, WIDTH_FITS } from "@/lib/calculators/keyway";
import { useLocale } from "@/lib/i18n/locale-context";
import { readStoredDiameter, storeDiameter } from "@/lib/tools";
import { fmtMm, mmFromUm } from "@/lib/utils";
import {
  CadCallout,
  CalcEyebrow,
  CalcPanel,
  CopyLink,
  CopyResult,
  Field,
  KindDot,
  Note,
  NumInput,
  ResultGrid,
  SourceLink,
  SelectInput,
  ValidatedNumField,
} from "@/components/calculators/calc-ui";
import { SourceMetaBadge } from "@/components/calculators/source-meta";
import { metaCopyLine, type EngineeringSourceMeta } from "@/lib/engineering-meta";

const KEYWAY_META: EngineeringSourceMeta = {
  basisType: "standard",
  reference: "DIN 6885-1:2021-11 (Elesa+Ganter, Rexnord Modulflex)",
  status: "current",
  checkedDate: "2026-12-17",
  sourceUrl: "https://www.dinmedia.de/en/standard/din-6885-1/346315269",
  validityRange: {
    nl: "6 < d ≤ 110 mm, hoge vorm. Exclusief DIN 6885-2 (hoge vorm voor gereedschapsmachines) en DIN 6885-3 (lage vorm).",
    en: "6 < d ≤ 110 mm, deep pattern. Excludes DIN 6885-2 (deep pattern for machine tools) and DIN 6885-3 (shallow pattern).",
  },
  assumptions: {
    nl: "Alleen geometrie — bepaalt geen overgebracht koppel, spielengte of contactdruk. H9/D10 glijd-label is een werkplaats-/UNI-conventie, niet de benoemde passing in de 2021-tekst.",
    en: "Geometry only — does not size transmitted torque, key length or contact pressure. H9/D10 sliding label is a shop/UNI convention, not the named fit in the 2021 text.",
  },
};

const WIDTH_PAIRS = [
  { value: "P9-P9", shaft: "P9", hub: "P9" },
  { value: "N9-JS9", shaft: "N9", hub: "JS9" },
  { value: "H9-D10", shaft: "H9", hub: "D10" },
] as const;

const rangeLabelNl = (over: number, to: number) => `boven ${over} t/m ${to}`;
const rangeLabelEn = (over: number, to: number) => `above ${over} up to ${to}`;
const rangeLabelDisplay = (over: number, to: number) => `>${over} – ≤${to}`;

const T = {
  nl: {
    heading: "Spiebanen bij as-Ø",
    intro: "As-Ø in mm, DIN 6885-1 (bovengrens inclusief; Ø 6 mm valt net buiten de eerste rij).",
    diameterLabel: "As-Ø (mm)",
    fitLabel: "Breedtepassing as / naaf (optioneel)",
    fitNone: "Geen passing geselecteerd",
    fitError: "Kies een ondersteunde breedtepassing of wis de selectie.",
    shaftWidth: "Spiebaan as · breedte b",
    hubWidth: "Spiebaan naaf · breedte b",
    selectedNote:
      "Zelf gekozen passing; controleer geschiktheid voor de toepassing. Afwijkingen: bovenmaat / ondermaat. Schema toont nominale breedte.",
    fillDiameter: "Vul een as-Ø in mm in.",
    invalidDiameter: "Vul een geldige as-Ø in mm in (maximaal 6 decimalen).",
    noRow: (d: number) =>
      `Geen rij in DIN 6885-1 voor Ø ${String(d).replace(".", ",")} mm. De tabel begint boven 6 mm tot en met 110 mm.`,
    shaftAt: (d: number, range: string) => `As Ø ${String(d).replace(".", ",")} mm · ${range}`,
    keyBH: "Bijpassende spie b × h (referentie)",
    t1: "Spiebaan as · diepte t₁",
    t2: "Spiebaan naaf · diepte t₂",
    width: "Nominale groefbreedte b",
    widthNote:
      "Kies de breedtepassing voor as en naaf op basis van de toepassing; zie de klassen hieronder. De nominale breedte alleen is geen volledige maatspecificatie.",
    tableTitle: "Spie en groefdiepte (DIN 6885-1)",
    thShaft: "As Ø d (mm)",
    thKey: "Spie b × h",
    thT1: "t₁ as",
    thT2: "t₂ naaf",
    thTol: "Tol. diepte",
    source: "Elesa+Ganter · DIN 6885/1 · 6 < d ≤ 50 mm (PDF)",
    widthTolTitle: "Breedtetolerantie b",
    p9Title: "P9 / P9 — vast",
    p9Body: "Standaard. As en naaf beide P9. Spie zit strak; geschikt voor wisselende belasting.",
    n9Title: "N9 / JS9 — licht",
    n9Body: "As N9, naaf JS9. Makkelijker monteren. Alleen als de toepassing dat toelaat.",
    h9Title: "H9 / D10 — glijdend",
    h9Body:
      "Werkplaats-/UNI-conventie voor verschuifbare naven. DIN 6885-1:2021 noemt P9 sluitend en N9/JS9 vrij.",
    thClass: "Klasse",
    thBounds: "Bovenmaat / ondermaat",
    forB: (b: number, d: number) =>
      `Voor b = ${b} mm (Ø ${String(d).replace(".", ",")} mm). Spleet = gatbasis, per ISO 286-2.`,
    fillForTable: "Vul een as-Ø in bovenaan de pagina voor de numerieke boven-/ondermaat van b.",
    footnote:
      "DIN 6885-1 betreft de hoge vorm. H9/D10 is werkplaats-/UNI-conventie, niet de benoemde glijdpassing in DIN 6885-1:2021. Controleer kritieke maten in de actuele norm.",
  },
  en: {
    heading: "Keyways at shaft Ø",
    intro:
      "Shaft Ø in mm, DIN 6885-1 (upper bound inclusive; Ø 6 mm falls just outside the first row).",
    diameterLabel: "Shaft Ø (mm)",
    fitLabel: "Shaft / hub width fit (optional)",
    fitNone: "No fit selected",
    fitError: "Choose a supported width fit or clear the selection.",
    shaftWidth: "Shaft keyway · width b",
    hubWidth: "Hub keyway · width b",
    selectedNote:
      "User-selected fit; check suitability for the application. Deviations: upper / lower. Diagram shows nominal width.",
    fillDiameter: "Enter a shaft Ø in mm.",
    invalidDiameter: "Enter a valid shaft Ø in mm (up to 6 decimal places).",
    noRow: (d: number) =>
      `No row in DIN 6885-1 for Ø ${d} mm. The table starts above 6 mm up to and including 110 mm.`,
    shaftAt: (d: number, range: string) => `Shaft Ø ${d} mm · ${range}`,
    keyBH: "Mating key b × h (reference)",
    t1: "Shaft keyway · depth t₁",
    t2: "Hub keyway · depth t₂",
    width: "Nominal groove width b",
    widthNote:
      "Select the shaft and hub width fits for the application; see the classes below. Nominal width alone is not a complete dimension specification.",
    tableTitle: "Key and groove depth (DIN 6885-1)",
    thShaft: "Shaft Ø d (mm)",
    thKey: "Key b × h",
    thT1: "t₁ shaft",
    thT2: "t₂ hub",
    thTol: "Depth tol.",
    source: "Elesa+Ganter · DIN 6885/1 · 6 < d ≤ 50 mm (PDF)",
    widthTolTitle: "Width tolerance b",
    p9Title: "P9 / P9 — fixed",
    p9Body: "Standard. Shaft and hub both P9. Key sits tight; suitable for variable loads.",
    n9Title: "N9 / JS9 — light",
    n9Body: "Shaft N9, hub JS9. Easier to assemble. Only where the application allows it.",
    h9Title: "H9 / D10 — sliding",
    h9Body:
      "Shop/UNI convention for sliding hubs. DIN 6885-1:2021 calls P9 close-fit and N9/JS9 free.",
    thClass: "Class",
    thBounds: "Upper / lower deviation",
    forB: (b: number, d: number) => `For b = ${b} mm (Ø ${d} mm). Gap = hole basis, per ISO 286-2.`,
    fillForTable:
      "Enter a shaft Ø at the top of the page for the numeric upper/lower deviation of b.",
    footnote:
      "DIN 6885-1 covers the deep pattern. H9/D10 is a shop/UNI convention, not the named sliding fit in DIN 6885-1:2021. Check critical dimensions in the current standard.",
  },
};

export function KeywaysCalc() {
  const { locale } = useLocale();
  const t = T[locale];
  const tr = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const rangeLabel = locale === "nl" ? rangeLabelNl : rangeLabelEn;
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState(
    search.get("mode") ?? (search.has("rev0") || search.has("rev1") ? "key" : "shaft"),
  );
  const byKey = mode === "key";
  const [width, setWidth] = useState(search.get("rev0") ?? "");
  const [height, setHeight] = useState(search.get("rev1") ?? "");
  const [widthFit, setWidthFit] = useState<string | null>(search.get("widthFit"));
  const pair = WIDTH_PAIRS.find((item) => item.value === widthFit);
  const fitError = widthFit !== null && !pair ? t.fitError : undefined;
  const [diameter, setDiameter] = useState(
    () => search.get("d") ?? readStoredDiameter({ min: 7, max: 110 }),
  );

  useEffect(() => {
    const next = new URLSearchParams(search);
    next.set("d", diameter);
    if (mode === "shaft" && !width && !height) next.delete("mode");
    else next.set("mode", mode);
    if (width) next.set("rev0", width);
    else next.delete("rev0");
    if (height) next.set("rev1", height);
    else next.delete("rev1");
    if (widthFit === null) next.delete("widthFit");
    else next.set("widthFit", widthFit);
    navigate({ search: `?${next}`, hash: location.hash }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diameter, widthFit, mode, width, height]);

  const d = parseDimension(diameter);
  const b = parseQty(width);
  const h = parseQty(height);
  const keyError = (v: number | null) =>
    v == null || !Number.isInteger(v) || v <= 0
      ? tr("Vul een positieve hele maat in mm in.", "Enter a positive whole number in mm.")
      : undefined;
  const row = byKey
    ? (KEYWAYS.find((k) => k.b === b && k.h === h) ?? null)
    : mode === "shaft"
      ? lookupKeyway(d)
      : null;
  const diameterError = !Number.isFinite(d)
    ? diameter.trim() === ""
      ? t.fillDiameter
      : t.invalidDiameter
    : !row
      ? t.noRow(d)
      : undefined;
  const lookupError = byKey
    ? !keyError(b) && !keyError(h) && !row
      ? tr(
          "Geen combinatie in deze tabel. Controleer de nominale breedte en hoogte.",
          "No match in this table. Check the nominal width and height.",
        )
      : undefined
    : mode === "shaft"
      ? diameterError
      : tr("Kies een rekenrichting.", "Select a calculation mode.");
  const shaftLabel = row
    ? byKey
      ? tr("Asbereik", "Shaft range") + ` · ${row.over} < d ≤ ${row.to} mm`
      : t.shaftAt(d, rangeLabelDisplay(row.over, row.to))
    : "";
  const activeLabel = row ? rangeLabel(row.over, row.to) : "";

  function onDia(v: string) {
    setDiameter(v);
    const next = parseDimension(v);
    if (Number.isInteger(next) && lookupKeyway(next)) storeDiameter(String(next));
  }

  const depth = (value: number) =>
    `${numberFor(locale, fmtMm, value)} +${numberFor(locale, fmtMm, row!.depthTol)}/0 mm`;
  const widthItems =
    row && pair
      ? [
          { label: t.shaftWidth, fit: pair.shaft },
          { label: t.hubWidth, fit: pair.hub },
        ].map(({ label, fit }) => {
          const tolerance = keyWidthTol(row.b, fit)!;
          return {
            label,
            value: `${row.b} ${fit} (${numberFor(locale, mmFromUm, tolerance.ES)} / ${numberFor(locale, mmFromUm, tolerance.EI)} mm)`,
          };
        })
      : row
        ? [{ label: t.width, value: `${row.b} mm` }]
        : [];
  const widthNotice = pair
    ? t.selectedNote
    : fitError
      ? `${t.fitError} ${t.widthNote}`
      : t.widthNote;
  const conventionNote = pair?.value === "H9-D10" ? t.h9Body : null;
  const featureLines = row
    ? [
        `${t.t1}: ${depth(row.t1)}`,
        `${t.t2}: ${depth(row.t2)}`,
        ...widthItems.map(({ label, value }) => `${label}: ${value}`),
        widthNotice,
        ...(conventionNote ? [conventionNote] : []),
      ]
    : [];
  const copy = row
    ? [
        shaftLabel,
        ...featureLines,
        `${t.keyBH}: ${row.b} × ${row.h} mm`,
        metaCopyLine(KEYWAY_META, locale),
      ].join("\n")
    : "";

  return (
    <>
      <CalcPanel>
        <CalcEyebrow />
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
          {byKey ? tr("Asbereik bij spiemaat", "Shaft range by key size") : t.heading}
        </h2>
        <div
          className="my-4 flex flex-wrap gap-2"
          role="group"
          aria-label={tr("Wat wil je bepalen?", "What do you need?")}
        >
          {[
            ["shaft", tr("Spie bij asmaat", "Key from shaft")],
            ["key", tr("Asbereik bij spie", "Shaft range from key")],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="rounded-md border border-border-strong px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:text-accent"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <Note>
          {byKey
            ? tr(
                "Gebruik de nominale breedte en hoogte van de spie. De ondergrens van het asbereik telt niet mee, de bovengrens wel.",
                "Enter nominal key width and height. The shaft range excludes the lower limit and includes the upper limit.",
              )
            : t.intro}
        </Note>
        {byKey ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <ValidatedNumField
              label={tr("Spiebreedte b (mm)", "Key width b (mm)")}
              id="key-width"
              value={width}
              onChange={setWidth}
              error={keyError(b)}
              validateInitially={search.has("rev0")}
            />
            <ValidatedNumField
              label={tr("Spiehoogte h (mm)", "Key height h (mm)")}
              id="key-height"
              value={height}
              onChange={setHeight}
              error={keyError(h)}
              validateInitially={search.has("rev1")}
            />
          </div>
        ) : (
          mode === "shaft" && (
            <div className="mt-6 max-w-xs">
              <Field label={t.diameterLabel}>
                <NumInput
                  id="key-diameter"
                  value={diameter}
                  onChange={onDia}
                  aria-invalid={Boolean(diameterError)}
                  aria-describedby={diameterError ? "key-diameter-error" : undefined}
                />
              </Field>
            </div>
          )
        )}
        <div className="mt-4 flex max-w-sm flex-col gap-2 text-sm text-muted">
          <label htmlFor="key-width-fit">{t.fitLabel}</label>
          <SelectInput
            id="key-width-fit"
            value={pair?.value ?? (widthFit === null ? "none" : "invalid")}
            onChange={(value) => setWidthFit(value === "none" ? null : value)}
            aria-invalid={Boolean(fitError)}
            aria-describedby={fitError ? "key-width-fit-error" : undefined}
          >
            <option value="none">{t.fitNone}</option>
            {fitError && (
              <option value="invalid" disabled>
                {t.fitError}
              </option>
            )}
            {WIDTH_PAIRS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.shaft} / {item.hub}
              </option>
            ))}
          </SelectInput>
          {fitError && (
            <p id="key-width-fit-error" role="alert" className="text-sm text-danger">
              {fitError}
            </p>
          )}
        </div>
        {lookupError ? (
          <p id="key-diameter-error" className="mt-5 text-sm text-danger" role="alert">
            {lookupError}
          </p>
        ) : row ? (
          <>
            <p className="mt-5 text-sm text-muted" role="status">
              {shaftLabel}
            </p>
            <ResultGrid
              items={[
                { label: t.t1, value: depth(row.t1) },
                { label: t.t2, value: depth(row.t2) },
                ...widthItems,
                { label: t.keyBH, value: `${row.b} × ${row.h} mm` },
              ]}
            />
            <Note>{widthNotice}</Note>
            {conventionNote && <Note>{conventionNote}</Note>}
            <CadCallout
              designation={`${t.t1}: ${depth(row.t1)}`}
              limits={`${t.t2}: ${depth(row.t2)} · ${widthItems.map(({ label, value }) => `${label}: ${value}`).join(" · ")}`}
              copyText={featureLines.join("\n")}
            />
            <div className="flex flex-wrap gap-2">
              <CopyResult text={copy} />
              <CopyLink />
            </div>
          </>
        ) : null}
        <SourceMetaBadge meta={KEYWAY_META} />
      </CalcPanel>
      <SchemaPanel
        caption={
          locale === "en"
            ? "Technical diagram · dimensions in mm · schematic, not to scale"
            : "Technisch schema · maten in mm · schematisch, niet op schaal"
        }
      >
        <KeywaySection row={row} />
      </SchemaPanel>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.tableTitle}
        </h2>
        <div className="table-scroll mt-4" tabIndex={0}>
          <table className="ref-table">
            <thead>
              <tr>
                <th>{t.thShaft}</th>
                <th>{t.thKey}</th>
                <th>{t.thT1}</th>
                <th>{t.thT2}</th>
                <th>{t.thTol}</th>
              </tr>
            </thead>
            <tbody>
              {KEYWAYS.map((k) => {
                const key = rangeLabel(k.over, k.to);
                return (
                  <tr key={key} className={key === activeLabel ? "is-active" : ""}>
                    <th scope="row">{rangeLabelDisplay(k.over, k.to)}</th>
                    <td>
                      {k.b} × {k.h}
                    </td>
                    <td>{numberFor(locale, fmtMm, k.t1)}</td>
                    <td>{numberFor(locale, fmtMm, k.t2)}</td>
                    <td>0 / +{numberFor(locale, fmtMm, k.depthTol)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SourceLink href="https://www.elesa-ganter.com/static/technicaldata/files/DIN6885_Keyways_EN.pdf">
          {t.source}
        </SourceLink>
        <SourceLink href="https://www.ramstromtransmission.se/storage/B3AB877184804F6A1859D113C81A3AC43264502CAE13BDFECD8BA38ADC77E221/f8fc3ed815744ff1b3c954639f2be08f/pdf/media/f4ca9ad49ca947808d1c9a3ac9498159/Katalog-Rexnord-Modulflex-BSD-001_catalog.pdf#page=24">
          Rexnord Modulflex · 10 &lt; d ≤ 110 mm (PDF, p. 24)
        </SourceLink>
        <Note>
          {tr(
            "In deze tool is t₁ de asgroefdiepte. Elesa+Ganter noemt die maat t₄.",
            "This tool labels shaft keyway depth t₁. Elesa+Ganter labels it t₄.",
          )}
        </Note>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          {t.widthTolTitle}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <article className="rounded-lg border border-border bg-surface p-4">
            <p className="flex items-center gap-2 font-medium text-ink">
              <KindDot kind="vast" /> {t.p9Title}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t.p9Body}</p>
          </article>
          <article className="rounded-lg border border-border bg-surface p-4">
            <p className="flex items-center gap-2 font-medium text-ink">
              <KindDot kind="overgang" /> {t.n9Title}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t.n9Body}</p>
          </article>
          <article className="rounded-lg border border-border bg-surface p-4">
            <p className="flex items-center gap-2 font-medium text-ink">
              <KindDot kind="los" /> {t.h9Title}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t.h9Body}</p>
          </article>
        </div>

        {row ? (
          <div className="table-scroll mt-6" tabIndex={0}>
            <table className="ref-table">
              <thead>
                <tr>
                  <th>{t.thClass}</th>
                  <th>{t.thBounds}</th>
                </tr>
              </thead>
              <tbody>
                {WIDTH_FITS.map((fit) => {
                  const wt = keyWidthTol(row.b, fit);
                  return (
                    <tr key={fit}>
                      <th scope="row" className="normal-case">
                        {fit}
                      </th>
                      <td>
                        {wt
                          ? `${numberFor(locale, mmFromUm, wt.ES)} / ${numberFor(locale, mmFromUm, wt.EI)} mm`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-subtle">
              {byKey ? `b = ${row.b} mm · ISO 286-2` : t.forB(row.b, d)}
            </p>
          </div>
        ) : (
          <p className="mt-6 text-sm text-muted" role="status">
            {byKey
              ? tr("Kies een spiemaat uit de tabel.", "Use a key size from the table.")
              : t.fillForTable}
          </p>
        )}

        <SourceLink href="https://www.elesa-ganter.com/static/technicaldata/files/DIN6885_Keyways_EN.pdf">
          {t.source}
        </SourceLink>
        <p className="mt-1 text-xs leading-relaxed text-subtle">{t.footnote}</p>
      </section>
    </>
  );
}
