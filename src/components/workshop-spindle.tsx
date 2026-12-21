import { useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { machining } from "@/lib/calculators/machining";
import {
  WORKSHOP_CUTTING_DATA,
  workshopCatalogFeed,
  spindleInput,
  type MachiningOperation,
} from "@/lib/calculators/workshop-cutting-data";
import { NumInput } from "./calculators/calc-ui";

const diameterLabels = {
  drill: ["Boor-Ø (mm)", "Drill Ø (mm)"],
  mill: ["Effectieve snij-Ø (mm)", "Effective cutting Ø (mm)"],
  turn: ["Werkstuk-Ø op de snede (mm)", "Workpiece Ø at the cut (mm)"],
} as const;

export function WorkshopSpindle({ operation }: { operation: MachiningOperation }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [diameter, setDiameter] = useState("");
  const [mode, setMode] = useState<"manual" | "catalog">("manual");
  const [manualVc, setManualVc] = useState("");
  const [material, setMaterial] = useState("");
  const [rpmInput, setRpmInput] = useState("");
  const [feedInput, setFeedInput] = useState("");
  const [teethInput, setTeethInput] = useState("");
  const [useCatalogFeed, setUseCatalogFeed] = useState(false);
  const mill = operation === "mill";
  const feedUnit = mill ? t("mm/tand", "mm/tooth") : t("mm/omw", "mm/rev");
  const preset = WORKSHOP_CUTTING_DATA[operation];
  const row = mode === "catalog" ? preset.materials.find((entry) => entry.code === material) : null;
  const d = spindleInput(diameter);
  const supported =
    mode === "manual" ||
    (d !== null && (!preset.diameter || (d >= preset.diameter[0] && d <= preset.diameter[1])));
  const vc = mode === "manual" ? spindleInput(manualVc) : supported ? (row?.start ?? null) : null;
  const result = d !== null && vc !== null ? machining(d, vc, false, null, false) : null;
  const format = (n: number) =>
    n.toLocaleString(locale, { maximumSignificantDigits: 5, useGrouping: false });
  const entered = (n: number) =>
    n.toLocaleString(locale, { maximumFractionDigits: 6, useGrouping: false });
  const rpmOverride = spindleInput(rpmInput);
  const invalidRpm = Boolean(rpmInput.trim()) && rpmOverride === null;
  const actual =
    (result || (mode === "manual" && !manualVc.trim())) && d !== null && rpmOverride !== null
      ? machining(d, rpmOverride, true, null, false)
      : null;
  const catalogStep = supported ? workshopCatalogFeed(row ?? null, d) : null;
  // Never reuse an earlier manual feed when the selected catalog has no row.
  const step = useCatalogFeed ? catalogStep : spindleInput(feedInput);
  const missingCatalogFeed = useCatalogFeed && catalogStep === null;
  const invalidFeed = !useCatalogFeed && Boolean(feedInput.trim()) && step === null;
  const teethValue = spindleInput(teethInput);
  const teeth = mill
    ? teethValue !== null && Number.isInteger(teethValue) && teethValue <= 1000
      ? teethValue
      : null
    : 1;
  const missingTeeth = mill && teeth === null && (step !== null || Boolean(teethInput.trim()));
  const usedRpm = invalidRpm ? null : (actual?.rpm ?? result?.rpm ?? null);
  const feedResult =
    d !== null && usedRpm !== null && step !== null && teeth !== null
      ? machining(d, usedRpm, true, step, false, teeth)
      : null;
  const outsideCatalog = actual && row && (actual.vc < row.min || actual.vc > row.max);
  const href =
    "/calculators/machining?" +
    new URLSearchParams({
      op: operation,
      ...(d !== null ? { d: String(d) } : {}),
      ...(actual ? { speed: "rpm", rpm: String(actual.rpm) } : result ? { vc: String(vc) } : {}),
      ...(feedResult && step !== null
        ? {
            feed: "step",
            ...(mill ? { fz: String(step), z: String(teeth) } : { fn: String(step) }),
          }
        : { feed: "none" }),
    });
  const inputHint = t(
    "Gebruik een positieve waarde t/m 1 000 000 met maximaal 6 decimalen.",
    "Use a positive value up to 1,000,000 with up to 6 decimal places.",
  );
  const message =
    d === null
      ? diameter.trim()
        ? inputHint
        : t("Vul de diameter in.", "Enter the diameter.")
      : !supported
        ? t(
            "Deze diameter valt buiten de tabel. Vul de snijsnelheid handmatig in.",
            "This diameter is outside the table. Enter cutting speed manually.",
          )
        : mode === "catalog"
          ? t("Kies het werkstukmateriaal.", "Choose the workpiece material.")
          : manualVc.trim()
            ? inputHint
            : t(
                "Vul de snijsnelheid of het ingestelde toerental in.",
                "Enter cutting speed or set spindle speed.",
              );
  const warning = invalidRpm
    ? t("Ongeldig ingesteld toerental. ", "Invalid spindle speed setting. ") + inputHint
    : invalidFeed
      ? t("Ongeldige voeding. ", "Invalid feed. ") + inputHint
      : missingCatalogFeed && result
        ? t(
            "Geen tabelvoeding voor deze diameter. Vul de voeding zelf in.",
            "No catalog feed for this diameter. Enter feed manually.",
          )
        : missingTeeth
          ? t(
              "Vul het aantal effectieve tanden in (geheel getal 1–1000).",
              "Enter effective teeth (whole number 1–1000).",
            )
          : null;
  const speed = invalidRpm ? null : (actual ?? result);
  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          <div className="workshop-lookup__field">
            <label htmlFor="workshop-rpm-d">
              {diameterLabels[operation][locale === "nl" ? 0 : 1]}
            </label>
            <NumInput
              id="workshop-rpm-d"
              value={diameter}
              onChange={setDiameter}
              aria-invalid={Boolean(diameter) && (d === null || (mode === "catalog" && !supported))}
            />
          </div>
          <div
            className="workshop-lookup__choices workshop-lookup__fits workshop-spindle-source"
            role="group"
            aria-label={t("Bron snijsnelheid", "Cutting speed source")}
          >
            <button
              type="button"
              aria-pressed={mode === "manual"}
              onClick={() => {
                setMode("manual");
                setUseCatalogFeed(false);
              }}
            >
              {t("Handmatig", "Manual")}
            </button>
            <button
              type="button"
              aria-pressed={mode === "catalog"}
              onClick={() => setMode("catalog")}
            >
              {t("Fabrikantwaarde", "Manufacturer data")}
            </button>
          </div>
          {mode === "catalog" ? (
            <>
              <div>
                <p>
                  <strong>{preset.tool}</strong>
                </p>
                <p>{t(...preset.setup)}</p>
              </div>
              <div className="workshop-lookup__field">
                <label htmlFor="workshop-rpm-material">
                  {t("Werkstukmateriaal", "Workpiece material")}
                </label>
                <select
                  id="workshop-rpm-material"
                  value={material}
                  onChange={(event) => setMaterial(event.target.value)}
                >
                  <option value="">{t("Kies materiaal", "Choose material")}</option>
                  {preset.materials.map(({ code, names }) => (
                    <option key={code} value={code}>
                      {code} · {t(...names)}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-rpm-vc">
                {t("Snijsnelheid (m/min)", "Cutting speed (m/min)")}
              </label>
              <NumInput
                id="workshop-rpm-vc"
                value={manualVc}
                onChange={setManualVc}
                aria-invalid={Boolean(manualVc) && vc === null}
              />
            </div>
          )}
        </div>
        <div className="workshop-check-result" role="status" aria-atomic="true">
          {speed ? (
            <>
              <strong>{actual ? entered(actual.rpm) : format(speed.rpm)} rpm</strong>
              <p>
                {actual
                  ? t("Machine-instelling · werkelijke vc", "Machine setting · actual vc")
                  : mode === "catalog"
                    ? t("Starttoerental · vc", "Starting spindle speed · vc")
                    : t("Berekend toerental · vc", "Calculated spindle speed · vc")}{" "}
                {format(speed.vc)} m/min
              </p>
              {actual && result && (
                <p>
                  {mode === "catalog"
                    ? t("Startwaarde", "Start value")
                    : t("Berekend", "Calculated")}{" "}
                  {format(result.rpm)} rpm · vc {format(result.vc)} m/min
                </p>
              )}
              {feedResult?.rate != null && (
                <>
                  <p>
                    {mill
                      ? t("Tafelvoeding", "Table feed")
                      : operation === "drill"
                        ? t("Boorvoeding", "Drilling feed")
                        : t("Draaivoeding", "Turning feed")}
                    : <b>{format(feedResult.rate)} mm/min</b>
                  </p>
                  <p>
                    {entered(step!)} {feedUnit} ·{" "}
                    {actual
                      ? t("op ingesteld toerental", "at set speed")
                      : t("op berekend toerental", "at calculated speed")}
                  </p>
                </>
              )}
              {outsideCatalog && (
                <p className="workshop-spindle-warning">
                  {t(
                    "Snijsnelheid buiten het getoonde tabelbereik",
                    "Cutting speed outside the displayed catalog range",
                  )}{" "}
                  ({actual.vc < row.min ? "< " + row.min : "> " + row.max} m/min)
                </p>
              )}
              {row && (
                <p>
                  {t("Tabelbereik", "Catalog range")}: {row.min}–{row.max} m/min
                </p>
              )}
            </>
          ) : (
            !invalidRpm && <p>{message}</p>
          )}
          {warning && <p className="workshop-spindle-warning">{warning}</p>}
        </div>
        <details className="workshop-spindle-settings">
          <summary>
            {t("Machine-instelling en voeding (optioneel)", "Machine setting and feed (optional)")}
          </summary>
          <div className="workshop-check-inputs">
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-rpm-set">
                {t("Ingesteld toerental (rpm)", "Set spindle speed (rpm)")}
              </label>
              <NumInput
                id="workshop-rpm-set"
                value={rpmInput}
                onChange={setRpmInput}
                aria-invalid={invalidRpm}
              />
            </div>
            <p>
              {t(
                "Laat leeg om het berekende toerental te gebruiken.",
                "Leave blank to use calculated speed.",
              )}
            </p>
            <div className="workshop-lookup__field">
              <label htmlFor="workshop-rpm-feed">
                {mill
                  ? t("Voeding per tand (mm/tand)", "Feed per tooth (mm/tooth)")
                  : t("Voeding per omwenteling (mm/omw)", "Feed per revolution (mm/rev)")}
              </label>
              <NumInput
                id="workshop-rpm-feed"
                value={
                  useCatalogFeed ? (catalogStep === null ? "" : format(catalogStep)) : feedInput
                }
                onChange={(value) => {
                  setUseCatalogFeed(false);
                  setFeedInput(value);
                }}
                aria-invalid={invalidFeed}
              />
            </div>
            {catalogStep !== null && (
              <button
                type="button"
                className="workshop-action workshop-spindle-feed-button"
                aria-pressed={useCatalogFeed}
                onClick={() => setUseCatalogFeed(!useCatalogFeed)}
              >
                {t("Gebruik fabrikantwaarde", "Use manufacturer feed")}: {format(catalogStep)}{" "}
                {feedUnit}
              </button>
            )}
            {mill ? (
              <div className="workshop-lookup__field">
                <label htmlFor="workshop-rpm-teeth">
                  {t("Effectieve tanden (z)", "Effective teeth (z)")}
                </label>
                <NumInput
                  id="workshop-rpm-teeth"
                  value={teethInput}
                  onChange={setTeethInput}
                  aria-invalid={missingTeeth}
                />
              </div>
            ) : (
              <p>{t("Laat leeg bij handvoeding.", "Leave blank for hand feed.")}</p>
            )}
          </div>
        </details>
        {mode === "catalog" && (
          <a href={preset.source} target="_blank" rel="noopener noreferrer">
            {t("Bron: startwaarden Sandvik", "Source: Sandvik starting values")}
          </a>
        )}
        {speed && (
          <p>
            {operation === "turn"
              ? t(
                  "Bij constant vc neemt rpm toe bij kleinere Ø. Begrens het toerental volgens machine, klauwplaat en opspanning.",
                  "With constant surface speed, rpm increases at smaller diameters. Limit spindle speed for the machine, chuck and workholding.",
                )
              : t(
                  "Controleer de toerentallimiet van machine, houder en gereedschap.",
                  "Check the speed limits of the machine, holder and tool.",
                )}
          </p>
        )}
        {speed && !warning && (
          <Link to={href}>
            {t("Open toerental en voeding", "Open spindle speed and feed")}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}
