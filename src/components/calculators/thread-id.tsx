import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { identifyThread, THREAD_CATALOG } from "@/lib/calculators/thread-id";
import { Field, NumInput, SelectInput, SourceLink } from "./calc-ui";
import "./shop.css";

function decimal(raw: string) {
  const input = raw.trim().replace(",", ".");
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input) ? Number(input) : NaN;
}

function Profile({ label }: { label: string }) {
  return (
    <svg viewBox="0 -10 340 152" role="img" aria-label={label} className="tool-blueprint w-full">
      <g fill="none" stroke="currentColor">
        <path d="M22 74H322" strokeDasharray="12 3 2 3" />
        {[0, 1].map((side) => (
          <path
            key={side}
            fill="var(--color-line-strong)"
            transform={side ? "translate(0 148) scale(1 -1)" : undefined}
            d={"M72 74V54" + "l12 -18h8l12 18h6".repeat(6) + "V74"}
          />
        ))}
      </g>
      <g fill="var(--color-accent)" stroke="var(--color-accent)">
        <path
          d="M80 36H28M80 112H28M38 31V117M34 40l8 -8M34 116l8 -8M126 32V9M164 32V9M119 18H171M122 22l8 -8M160 22l8 -8"
          fill="none"
        />
        <g fontSize="18" stroke="none">
          <text x="12" y="65">
            Ø
          </text>
          <text x="139" y="15">
            P
          </text>
        </g>
      </g>
    </svg>
  );
}

export function ThreadId() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useState(() => new URLSearchParams(search));
  function change(values: Record<string, string>) {
    const next = new URLSearchParams(params);
    Object.entries(values).forEach(([k, v]) => next.set(k, v));
    setParams(next);
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  }
  const od = params.get("od") ?? "8";
  const pitch = params.get("pitch") ?? "1.25";
  const unit = params.get("unit") ?? "mm";
  const shape = params.get("shape") ?? "unknown";
  const candidates = identifyThread(decimal(od), decimal(pitch), unit, shape);
  const mm = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 4 }) + " mm";
  const straight = t("Cilindrisch", "Parallel"),
    tapered = t("Conisch", "Tapered");
  function name(row: (typeof THREAD_CATALOG)[number]) {
    return locale === "nl" ? row.name.replace(".", ",") : row.name;
  }
  const preset = THREAD_CATALOG.find(
    (row) =>
      row.od === decimal(od) &&
      shape === row.shape &&
      (row.tpi ? "tpi" : "mm") === unit &&
      (row.tpi ?? row.pitch) === decimal(pitch),
  );
  const validUnit = ["mm", "tpi"].includes(unit);
  const validShape = ["straight", "taper", "unknown"].includes(shape);
  return (
    <div className="shop-grid">
      <section className="shop-panel">
        <h2>{t("Buitendraad meten", "Measure an external thread")}</h2>
        <Field label={t("Bekende maat opzoeken", "Look up a known size")}>
          <SelectInput
            id="thread-id-size"
            value={preset?.name ?? ""}
            onChange={(v) => {
              const row = THREAD_CATALOG.find((e) => e.name === v);
              if (row)
                change({
                  od: String(row.od),
                  pitch: String(row.tpi ?? row.pitch),
                  unit: row.tpi ? "tpi" : "mm",
                  shape: row.shape,
                });
              else change({ od: "", pitch: "", unit: "mm", shape: "unknown" });
            }}
          >
            <option value="">{t("Eigen meting", "Custom measurement")}</option>
            {THREAD_CATALOG.map((row) => (
              <option key={row.name} value={row.name}>
                {name(row)}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="shop-fields">
          <Field label={t("Buitendiameter Ø (mm)", "Outside diameter Ø (mm)")}>
            <NumInput
              id="thread-id-od"
              value={od}
              onChange={(v) => change({ od: v })}
              aria-invalid={!(decimal(od) > 0)}
            />
          </Field>
          <Field label={t("Draadvorm", "Thread shape")}>
            <SelectInput
              id="thread-id-shape"
              value={validShape ? shape : ""}
              aria-invalid={!validShape}
              onChange={(v) => change({ shape: v })}
            >
              {!validShape && (
                <option disabled value="">
                  —
                </option>
              )}
              <option value="unknown">{t("Onbekend", "Unknown")}</option>
              <option value="straight">{straight}</option>
              <option value="taper">{tapered}</option>
            </SelectInput>
          </Field>
          <Field label={t("Eenheid spoed", "Pitch unit")}>
            <SelectInput
              id="thread-id-unit"
              value={validUnit ? unit : ""}
              aria-invalid={!validUnit}
              onChange={(v) => change({ unit: v, pitch: "" })}
            >
              {!validUnit && (
                <option disabled value="">
                  —
                </option>
              )}
              <option value="mm">mm</option>
              <option value="tpi">TPI</option>
            </SelectInput>
          </Field>
          <Field
            label={
              unit === "tpi"
                ? t("Gangen per inch", "Threads per inch")
                : t("Spoed P (mm)", "Pitch P (mm)")
            }
          >
            <NumInput
              id="thread-id-pitch"
              value={pitch}
              onChange={(v) => change({ pitch: v })}
              aria-invalid={!(decimal(pitch) > 0)}
            />
          </Field>
        </div>
        <Profile
          label={t(
            "Cilindrisch voorbeeld met buitendiameter en spoed tussen twee toppen",
            "Parallel example with outside diameter and crest-to-crest pitch",
          )}
        />
        <p className="shop-note">
          {t(
            "Meet over de toppen op meerdere plaatsen. Gebruik bij conische draad de diameter rond de vierde volle gang vanaf het uiteinde. Controleer de spoed met een draadkam.",
            "Measure across crests at several points. For a taper, use the diameter near the fourth full thread from the end. Verify pitch with a thread gauge.",
          )}
        </p>
      </section>
      <section className="shop-panel">
        <h2>{t("Mogelijke overeenkomsten", "Possible matches")}</h2>
        {!candidates ? (
          <p role="alert" className="shop-error">
            {t(
              "Vul positieve waarden in en controleer vorm en eenheid.",
              "Enter positive values and check shape and unit.",
            )}
          </p>
        ) : (
          <div aria-live="polite">
            {!candidates.length && (
              <p role="alert">
                {t(
                  "Geen match in deze selectie. Controleer maat, eenheid en vorm.",
                  "No match in this selection. Check dimensions, units and shape.",
                )}
              </p>
            )}
            {candidates.map((row) => (
              <section key={row.name} className="mb-5">
                <h3 data-report-result className="text-xl">
                  {name(row)} ·{" "}
                  {row.family === "coarse"
                    ? t("grof", "coarse")
                    : row.family === "fine"
                      ? t("fijn", "fine")
                      : row.family}
                </h3>
                <dl className="shop-results">
                  <div>
                    <dt>{t("Vorm", "Shape")}</dt>
                    <dd>{row.shape === "straight" ? straight : tapered}</dd>
                  </div>
                  <div>
                    <dt>{t("Referentie Ø", "Reference Ø")}</dt>
                    <dd>{mm(row.od)}</dd>
                  </div>
                  <div>
                    <dt>
                      {t("Meting − referentie (Ø / spoed)", "Measured − reference (Ø / pitch)")}
                    </dt>
                    <dd>
                      {mm(decimal(od) - row.od)} /{" "}
                      {mm((unit === "tpi" ? 25.4 / decimal(pitch) : decimal(pitch)) - row.pitch)}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("Spoed", "Pitch")}</dt>
                    <dd>
                      {mm(row.pitch)}
                      {row.tpi && " · " + row.tpi.toLocaleString(locale) + " TPI"}
                    </dd>
                  </div>
                  {row.drill && (
                    <div>
                      <dt>{t("Tapboor voor snijtap", "Cutting tap drill")}</dt>
                      <dd>Ø{mm(row.drill)}</dd>
                    </div>
                  )}
                </dl>
              </section>
            ))}
          </div>
        )}
        <p className="shop-note">
          {t(
            "Controleer profiel en afdichting vóór montage. Een match bewijst geen uitwisselbaarheid. Gebruik voor vormtappen en pijpdraad de boortabel van de fabrikant.",
            "Verify profile and sealing before assembly. A match does not establish interchangeability. For forming taps and pipe threads use the manufacturer's drill chart.",
          )}
        </p>
        <details className="shop-note">
          <summary className="cursor-pointer">
            {t("Zoekbereik en bronnen", "Search limits and sources")}
          </summary>
          <p>
            {t(
              "Selectie van metrische, UNC-, UNF-, BSP- en NPT-buitendraden. Zoekmarges voor Ø ±0,4 mm (conisch ±0,65 mm) en voor spoed ±2%. Dit zijn geen fabricagetoleranties. Spoed in mm = 25,4 / TPI.",
              "Selected metric, UNC, UNF, BSP and NPT external threads. Search windows for Ø ±0.4 mm (taper ±0.65 mm) and pitch ±2%. These are not manufacturing tolerances. Pitch in mm = 25.4 / TPI.",
            )}
          </p>
          <SourceLink href="https://voelkel.com/en/products/threading-tools/hand-taps/mf-metric-fine">
            VÖLKEL · DIN 2181
          </SourceLink>
          <SourceLink href="https://www.alfra.sk/Data/2016/UserFiles/TipsEN.pdf#page=12">
            ALFRA · ISO
          </SourceLink>
          <SourceLink href="https://www.alliedmachine.com/getmedia/06ecedde-ec3d-446c-8f00-259e99610088/tdc-unified-national.pdf">
            Allied Machine · UNC / UNF
          </SourceLink>
          <SourceLink href="https://www.swagelok.com/-/media/distributor-media/a-b/bangalore/services/thread-and-endconnection-identification-guide.ashx#page=12">
            Swagelok · MS-13-77
          </SourceLink>
          <SourceLink href="https://www.wilson-company.com/images/document/HPD/Section_E_Technical.pdf#page=22">
            Parker · BSP
          </SourceLink>
        </details>
      </section>
    </div>
  );
}
