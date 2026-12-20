import { useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "@/lib/i18n/locale-context";
import { machining } from "@/lib/calculators/machining";
import {
  WORKSHOP_CUTTING_DATA,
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
  const href =
    "/calculators/machining?" +
    new URLSearchParams({
      op: operation,
      ...(d !== null ? { d: String(d) } : {}),
      ...(result ? { vc: String(vc) } : {}),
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
              onClick={() => setMode("manual")}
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
        {mode === "catalog" && (
          <a href={preset.source} target="_blank" rel="noopener noreferrer">
            {t("Bron: startwaarden Sandvik", "Source: Sandvik starting values")}
          </a>
        )}
        {result && (
          <p>
            {operation === "turn"
              ? t(
                  "Controleer het maximum van machine, klauwplaat en opspanning.",
                  "Check the machine, chuck and workholding speed limits.",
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
