import { useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { machining } from "@/lib/calculators/machining";
import {
  WORKSHOP_CUTTING_DATA,
  workshopCatalogFeed,
  type MachiningOperation,
} from "@/lib/calculators/workshop-cutting-data";
import { NumInput } from "./calculators/calc-ui";

const diameterLabels = {
  drill: ["Boor-Ø (mm)", "Drill Ø (mm)"],
  mill: ["Effectieve snij-Ø (mm)", "Effective cutting Ø (mm)"],
  turn: ["Werkstuk-Ø op de snede (mm)", "Workpiece Ø at the cut (mm)"],
} as const;

const positiveDecimal = (raw: string) => {
  const clean = raw.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n > 0 ? n : null;
};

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
  const canSetMachine = true;
  const mill = operation === "mill";
  const feedUnit = mill ? t("mm/tand", "mm/tooth") : t("mm/omw", "mm/rev");
  const preset = WORKSHOP_CUTTING_DATA[operation];
  const row = mode === "catalog" ? preset.materials.find((entry) => entry.code === material) : null;
  const d = positiveDecimal(diameter);
  const supported =
    mode === "manual" ||
    (d !== null && (!preset.diameter || (d >= preset.diameter[0] && d <= preset.diameter[1])));
  const vc =
    mode === "manual" ? positiveDecimal(manualVc) : supported ? (row?.start ?? null) : null;
  const result = d !== null && vc !== null ? machining(d, vc, false, null, false) : null;
  const format = (n: number) =>
    n.toLocaleString(locale, { maximumSignificantDigits: 5, useGrouping: false });
  const rpmOverride = canSetMachine ? positiveDecimal(rpmInput) : null;
  const invalidRpm = canSetMachine && Boolean(rpmInput.trim()) && rpmOverride === null;
  const actual =
    result && d !== null && rpmOverride !== null
      ? machining(d, rpmOverride, true, null, false)
      : null;
  const catalogStep = canSetMachine && supported ? workshopCatalogFeed(row ?? null, d) : null;
  const step = canSetMachine
    ? useCatalogFeed && catalogStep !== null
      ? catalogStep
      : positiveDecimal(feedInput)
    : null;
  const teethValue = positiveDecimal(teethInput);
  const teeth = mill
    ? teethValue !== null && Number.isInteger(teethValue) && teethValue <= 1000
      ? teethValue
      : null
    : 1;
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
      ...(canSetMachine
        ? feedResult && step !== null
          ? {
              feed: "step",
              ...(mill ? { fz: String(step), z: String(teeth) } : { fn: String(step) }),
            }
          : { feed: "none" }
        : {}),
    });
  const message =
    diameter && d === null
      ? t("Vul een positieve diameter in.", "Enter a positive diameter.")
      : mode === "catalog" && d !== null && !supported
        ? t(
            "Deze diameter valt buiten de tabel. Vul de snijsnelheid handmatig in.",
            "This diameter is outside the table. Enter cutting speed manually.",
          )
        : mode === "catalog"
          ? t(
              "Kies de materiaalcode die bij je werkstuk past.",
              "Select the material code matching your workpiece.",
            )
          : t("Vul de diameter en snijsnelheid in.", "Enter the diameter and cutting speed.");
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
          {result ? (
            <>
              <strong>{format(result.rpm)} rpm</strong>
              <p>
                {mode === "catalog"
                  ? t("Starttoerental", "Starting spindle speed")
                  : t("Berekend toerental", "Calculated spindle speed")}{" "}
                · vc {format(result.vc)} m/min
              </p>
              {actual && (
                <p>
                  {t("Machine-instelling", "Machine setting")}: <b>{format(actual.rpm)} rpm</b> ·{" "}
                  {t("werkelijke vc", "actual vc")} {format(actual.vc)} m/min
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
                    {format(step!)} {feedUnit} ·{" "}
                    {actual
                      ? t("op ingesteld toerental", "at set speed")
                      : t("op berekend toerental", "at calculated speed")}
                  </p>
                </>
              )}
              {outsideCatalog && (
                <p className="workshop-spindle-warning">
                  {t(
                    "De werkelijke snijsnelheid valt buiten het getoonde tabelbereik.",
                    "Actual cutting speed is outside the displayed catalog range.",
                  )}
                </p>
              )}
              {row && (
                <p>
                  {t("Tabelbereik", "Catalog range")}: {row.min}–{row.max} m/min
                </p>
              )}
            </>
          ) : (
            <p>{message}</p>
          )}
        </div>
        {canSetMachine && (
          <details className="workshop-spindle-settings">
            <summary>
              {t(
                "Machine-instelling en voeding (optioneel)",
                "Machine setting and feed (optional)",
              )}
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
                  "Neem de beschikbare stand over van je machine. Zonder invoer rekenen we met het berekende toerental.",
                  "Enter the available speed from your machine. Leave blank to use calculated speed.",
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
                  value={useCatalogFeed && catalogStep !== null ? format(catalogStep) : feedInput}
                  onChange={(value) => {
                    setUseCatalogFeed(false);
                    setFeedInput(value);
                  }}
                  aria-invalid={
                    !(useCatalogFeed && catalogStep !== null) &&
                    Boolean(feedInput.trim()) &&
                    positiveDecimal(feedInput) === null
                  }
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
                    aria-invalid={Boolean(teethInput.trim()) && teeth === null}
                  />
                </div>
              ) : (
                <p>
                  {t(
                    "Voeding invullen als je machine de voeding kan instellen. Laat dit bij handvoeding gerust leeg.",
                    "Enter feed if your machine has a feed setting. Leave it blank for hand feed.",
                  )}
                </p>
              )}
            </div>
          </details>
        )}
        {mode === "catalog" && (
          <a href={preset.source} target="_blank" rel="noopener noreferrer">
            {t("Bron: startwaarden Sandvik", "Source: Sandvik starting values")}
          </a>
        )}
        {result && (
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
        <Link to={href}>
          {t("Open toerental en voeding", "Open spindle speed and feed")}{" "}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
