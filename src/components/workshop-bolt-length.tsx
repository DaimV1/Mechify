import { useWorkshopState } from "@/lib/workshop-session";
import { useLocale } from "@/lib/i18n/locale-context";
import { assemblySources } from "@/lib/calculators/assembly";
import { boltInput, boltSizes, chooseBolt } from "@/lib/calculators/workshop-bolt-length";
import { NumInput } from "./calculators/calc-ui";
import "./workshop-lookup.css";
import "./workshop-bolt-length.css";

export function WorkshopBoltLength() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const n = (x: number) =>
    x.toLocaleString(locale, { maximumFractionDigits: 3, useGrouping: false });
  const [d, setD] = useWorkshopState("size", 8);
  const [mode, setMode] = useWorkshopState<"nut" | "lock" | "tap">("mode", "nut");
  const [plates, setPlates] = useWorkshopState("plates", [""]);
  const [head, setHead] = useWorkshopState("head", false);
  const [bottom, setBottom] = useWorkshopState("bottom", false);
  const [minDepth, setMinDepth] = useWorkshopState("minDepth", "");
  const [usable, setUsable] = useWorkshopState("usable", "");
  const [custom, setCustom] = useWorkshopState<string | null>("projection", null);
  const row = boltSizes.find((item) => item.d === d)!;
  const tap = mode === "tap";
  const baseProjection = Math.round(row.pitch * (mode === "lock" ? 3 : 2) * 1000) / 1000;
  const projection = custom ?? n(baseProjection);
  const values = plates.map(boltInput);
  const result = chooseBolt({
    d,
    plates: values,
    headWasher: head,
    joint:
      mode === "tap"
        ? { type: "tap", minDepth: boltInput(minDepth), usable: boltInput(usable) }
        : { type: mode, nutWasher: bottom, projection: boltInput(projection) },
  });
  const selected = result?.options[0];
  function field(id: string, label: string, value: string, set: (v: string) => void) {
    return (
      <div className="workshop-lookup__field">
        <label htmlFor={id}>{label} (mm)</label>
        <NumInput
          id={id}
          value={value}
          onChange={set}
          aria-invalid={!!value && !Number.isFinite(boltInput(value))}
        />
      </div>
    );
  }
  return (
    <div className="workshop-lookup workshop-lookup--compact workshop-bolt">
      <div className="workshop-lookup__panel">
        <div className="workshop-bolt-fields">
          <div className="workshop-lookup__field">
            <label htmlFor="wb-size">{t("Zeskantbout", "Hex bolt")} · ISO 4017</label>
            <select
              id="wb-size"
              value={d}
              onChange={(e) => {
                setD(Number(e.target.value));
                setCustom(null);
                setMinDepth("");
                setUsable("");
              }}
            >
              {boltSizes.map((r) => (
                <option key={r.d} value={r.d}>
                  M{r.d}
                </option>
              ))}
            </select>
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="wb-joint">{t("Verbinding", "Joint")}</label>
            <select
              id="wb-joint"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as typeof mode);
                setCustom(null);
              }}
            >
              <option value="nut">{t("Moer", "Nut")} · ISO 4032</option>
              <option value="lock">{t("Borgmoer", "Locknut")} · DIN 985</option>
              <option value="tap">{t("Getapt gat", "Tapped hole")}</option>
            </select>
          </div>
          {plates.map((v, i) => (
            <div key={i} className="workshop-bolt-plate">
              {field("wb-plate-" + i, t("Plaat ", "Plate ") + (i + 1), v, (next) =>
                setPlates(plates.map((p, j) => (j === i ? next : p))),
              )}
              {plates.length > 1 && (
                <button
                  type="button"
                  className="workshop-action"
                  aria-label={t("Verwijder plaat ", "Remove plate ") + (i + 1)}
                  onClick={() => setPlates(plates.filter((_, j) => i !== j))}
                >
                  −
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="workshop-action"
            onClick={() => setPlates([...plates, ""])}
          >
            + {t("Plaat toevoegen", "Add plate")}
          </button>
          <div className="workshop-bolt-washers">
            <label>
              <input type="checkbox" checked={head} onChange={(e) => setHead(e.target.checked)} />
              {t("Ring onder kop", "Head washer")}
            </label>
            {!tap && (
              <label>
                <input
                  type="checkbox"
                  checked={bottom}
                  onChange={(e) => setBottom(e.target.checked)}
                />
                {t("Ring onder moer", "Nut washer")}
              </label>
            )}
          </div>
          <p>
            ISO 7089 · {n(row.washer)} mm {t("per ring", "per washer")}
            {!tap && " · " + t("Moer max. ", "Max. nut ") + n(row[mode]) + " mm"}
          </p>
          {tap ? (
            <>
              {field(
                "wb-min",
                t("Min. inschroefdiepte", "Min. insertion depth"),
                minDepth,
                setMinDepth,
              )}
              {field("wb-usable", t("Bruikbare diepte", "Usable depth"), usable, setUsable)}
              <p>
                {t(
                  "Tel het getapte deel niet als plaat. Gebruik de vereiste diepte inclusief onvolledige draad aan de punt en de maximale diepte na aftrek van draaduitloop en bodemspeling.",
                  "Exclude the tapped part from the plates. Enter required insertion including incomplete threads at the tip and maximum depth after allowing for runout and bottom clearance.",
                )}
              </p>
            </>
          ) : (
            <>
              {field("wb-projection", t("Min. uitsteek", "Min. projection"), projection, setCustom)}
              <p>
                {t("Richtwaarde voor afgeschuind uiteinde", "Guide for chamfered end")} ·{" "}
                {mode === "lock" ? 3 : 2}P = {n(baseProjection)} mm
              </p>
            </>
          )}
        </div>
        <div role="status" aria-atomic="true">
          {!result ? (
            <p className="workshop-lookup__error">
              {t(
                "Vul alle maten in met positieve getallen tot 4 cijfers vóór en 3 na de komma.",
                "Enter positive dimensions using up to 4 integer and 3 decimal digits.",
              )}
            </p>
          ) : (
            <>
              {selected ? (
                <dl>
                  <div>
                    <dt>{t("Nominale bout", "Nominal bolt")}</dt>
                    <dd>
                      M{d} × {selected.length} <small>mm</small>
                    </dd>
                  </div>
                  <div>
                    <dt>{t("Klemlengte incl. ringen", "Grip incl. washers")}</dt>
                    <dd>{n(result.grip)} mm</dd>
                  </div>
                  <div>
                    <dt>
                      {tap
                        ? t("Inschroefdiepte", "Insertion depth")
                        : t("Uitsteek na moer", "Projection past nut")}
                    </dt>
                    <dd>{n(selected.reach)} mm</dd>
                  </div>
                  {result.options[1] && (
                    <div>
                      <dt>{t("Volgende lengte", "Next length")}</dt>
                      <dd>
                        M{d} × {result.options[1].length} <small>mm</small>
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="workshop-lookup__error">
                  {result.noThread
                    ? t(
                        "Klemlengte kleiner dan één spoed. Controleer de draaduitloop onder de kop.",
                        "Grip shorter than one pitch. Check thread runout under the head.",
                      )
                    : result.max !== null && result.min > result.max
                      ? t(
                          "De vereiste diepte is groter dan de bruikbare diepte.",
                          "Required depth exceeds usable depth.",
                        )
                      : t(
                          "Geen passende standaardlengte in deze reeks.",
                          "No matching standard length in this series.",
                        )}
                </p>
              )}
              {(result.max === null || result.max >= result.min) && (
                <p>
                  {t("Benodigde lengte", "Required length")} {result.max === null ? "≥ " : ""}
                  {n(result.min)}
                  {result.max !== null ? " – " + n(result.max) : ""} mm
                </p>
              )}
              {selected && result.options.some((x) => x.check) && (
                <p className="workshop-lookup__error">
                  {t(
                    "Meet vóór montage. De lengtetolerantie kan de grens overschrijden bij",
                    "Measure before assembly. Length tolerance can cross a limit for",
                  )}{" "}
                  {result.options
                    .filter((x) => x.check)
                    .map((x) => x.length + " ± " + n(x.tol) + " mm")
                    .join(", ")}
                  .
                </p>
              )}
              {selected && result.shortGrip && (
                <p className="workshop-lookup__error">
                  {t(
                    "Korte klemlengte. Controleer of de draad tot dicht genoeg bij de kop loopt.",
                    "Short grip. Check thread runout under the head.",
                  )}
                </p>
              )}
              {!tap && boltInput(projection) < baseProjection && (
                <p className="workshop-lookup__error">
                  {t(
                    "Uitsteek onder de richtwaarde. Controleer de eis.",
                    "Projection below the guide value. Check the requirement.",
                  )}
                </p>
              )}
            </>
          )}
        </div>
        {result && selected && (
          <BoltDrawing
            plates={values}
            top={result.top}
            bottom={result.bottom}
            nut={result.nut}
            length={selected.length}
            grip={result.grip}
            label={t("Klem", "Grip") + " " + n(result.grip) + " mm"}
          />
        )}
        <p>
          {t(
            "Nominale selectie vanaf onderkant kop. Controleer toleranties, vrije ruimte en sterkte apart.",
            "Nominal selection from under the head. Check tolerances, clearance and strength separately.",
          )}
        </p>
        <details>
          <summary>{t("Maten en bronnen", "Sizes and sources")}</summary>
          <p>
            M{d} · {row.min}–{row.max} mm · P = {n(row.pitch)} mm
          </p>
          <a href={assemblySources["4017"]} target="_blank" rel="noopener noreferrer">
            ISO 4017:2022 · {t("productklasse A", "grade A")}
          </a>
          {!tap && (
            <>
              <a
                href={
                  mode === "lock"
                    ? "https://eshop.boellhoff.de/out/media/pdf/DIN_985_Stahl_08_gv___de.pdf"
                    : "https://eshop.boellhoff.de/out/media/pdf/ISO_4032_Edelstahl_A2___de.pdf"
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Böllhoff · {mode === "lock" ? "DIN 985 (08)" : "ISO 4032 (A2)"}
              </a>
              <p>
                {t(
                  "Uitsteek volgens DIN 78:2013-04 §3.1 voor type CH. Speciale uiteinden vallen buiten de kaart.",
                  "Projection per DIN 78:2013-04 §3.1 for type CH. Special ends excluded.",
                )}
              </p>
            </>
          )}
          <a
            href="https://marketplacemedia.witglobal.net/source/marketplace/stmedia/wuerth/documents/documents/std.lang.all/29208700.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Würth · ISO 7089 (A4)
          </a>
        </details>
      </div>
    </div>
  );
}

function BoltDrawing({
  plates,
  top,
  bottom,
  nut,
  grip,
  length,
  label,
}: {
  plates: number[];
  top: number;
  bottom: number;
  nut: number;
  grip: number;
  length: number;
  label: string;
}) {
  const x = (value: number) => 42 + (218 * value) / length;
  return (
    <svg viewBox="0 0 290 132" className="workshop-bolt-sketch" aria-hidden="true">
      <g stroke="currentColor">
        {plates.map((plate, i) => (
          <rect
            key={i}
            x={x(top + plates.slice(0, i).reduce((a, b) => a + b, 0))}
            width={x(plate) - 42}
            y={31}
            height={72}
            fill={i % 2 ? "#34454c" : "#203740"}
          />
        ))}
        {top > 0 && <rect x={42} width={x(top) - 42} y={38} height={58} fill="#ffc189" />}
        {bottom > 0 && (
          <rect x={x(grip - bottom)} width={x(bottom) - 42} y={38} height={58} fill="#ffc189" />
        )}
        <rect
          x={x(grip)}
          width={nut ? x(nut) - 42 : 277 - x(grip)}
          y={nut ? 43 : 31}
          height={nut ? 48 : 72}
          fill={nut ? "#59656a" : "#34454c"}
        />
        <path
          d="M42 43H21L15 48V86L21 91H42Z M42 56H255L260 61V73L255 78H42Z"
          fill="#16292c"
          stroke="var(--cyan)"
        />
        <path d={`M42 26V18V22H260V18V26 M42 108V116V112H${x(grip)}v4v-8`} fill="none" />
      </g>
      <g fill="currentColor" textAnchor="middle" fontSize="13">
        <text x="151" y="15">
          L = {length} mm
        </text>
        <text x="145" y="129">
          {label}
        </text>
      </g>
    </svg>
  );
}
